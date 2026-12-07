import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import Coupon from "../models/coupon.model.js";
import { stripe } from "../lib/stripe.js";
import { CheckoutError, pricedLineItems } from "../services/checkout-products.js";
import { fulfillPaidSession, isPaid, isStoreSession, receipt } from "../services/record-checkout.js";

const hash = (value) => createHash("sha256").update(value).digest("hex");
const receiptCookie = (sessionId) => "dd_guest_" + hash(sessionId).slice(0, 24);
const keyPattern = /^[a-f0-9-]{32,64}$/i;

function storeUrl() {
	try {
		const url = new URL(process.env.CLIENT_URL || (process.env.NODE_ENV !== "production" ? "http://localhost:5173" : ""));
		if (["https:", "http:"].includes(url.protocol)) return url.href.replace(/\/+$/, "");
	} catch { /* handled below */ }
	throw new CheckoutError(503, "The store's checkout return URL is not configured.");
}

async function stripeDiscount(coupon) {
	const percent = Number(coupon.discountPercentage);
	if (!(percent > 0 && percent <= 100)) throw new CheckoutError(400, "This coupon has an invalid discount.");
	// One Stripe coupon for this account coupon, shared by concurrent attempts.
	const id = "dd_" + hash([coupon._id, coupon.code, percent].join(":"));
	try {
		return await stripe.coupons.create({ id, percent_off: percent, duration: "once", max_redemptions: 1 },
			{ idempotencyKey: "create-" + id });
	} catch (error) {
		if (error.code !== "resource_already_exists") throw error;
		return stripe.coupons.retrieve(id);
	}
}

function sendCheckoutError(res, action, error) {
	if (error instanceof CheckoutError) return res.status(error.status).json({ message: error.message });
	console.error(action, error.type || error.name, error.code || "", error.message);
	if (error.type === "StripeAuthenticationError") {
		return res.status(503).json({ message: "The store's Stripe connection needs attention. No new payment was confirmed." });
	}
	if (error.type === "StripeIdempotencyError") {
		return res.status(409).json({ message: "Your checkout details changed. Review your cart and try again." });
	}
	return res.status(502).json({ message: action === "Creating checkout"
		? "Checkout could not start. Please try again or contact the store."
		: "We could not confirm the order yet. Check again before placing another order." });
}

export async function createCheckoutSession(req, res) {
	try {
		const guest = !req.user;
		// Each guest attempt uses a random browser key; the raw key never appears in a receipt URL.
		const key = req.get("Idempotency-Key") || randomUUID();
		if (!keyPattern.test(key)) throw new CheckoutError(400, "Invalid checkout request key.");
		const { products, couponCode, giftCardCode } = req.body || {};
		if (guest && (couponCode || giftCardCode)) {
			throw new CheckoutError(400, "Account promotions cannot be used in guest checkout.");
		}
		// This supplied payment backend has no gift-card reservation or redemption service.
		if (giftCardCode) throw new CheckoutError(422, "Remove the gift card before checking out. This store cannot redeem it with Stripe yet.");

		const lineItems = await pricedLineItems(products);
		const metadata = { store: "dashdoor-v2", kind: guest ? "guest" : "account" };
		if (guest) metadata.guestProof = hash("guest-receipt:" + key);
		else metadata.userId = String(req.user._id);
		let discounts;
		if (couponCode) {
			if (typeof couponCode !== "string") throw new CheckoutError(400, "Invalid coupon.");
			const coupon = await Coupon.findOne({ userId: req.user._id, code: couponCode.trim().toUpperCase(), isActive: true,
				expirationDate: { $gt: new Date() } });
			if (!coupon) throw new CheckoutError(400, "This coupon has expired or is unavailable.");
			const discount = await stripeDiscount(coupon);
			if (!discount.valid) throw new CheckoutError(400, "This coupon is no longer available.");
			metadata.couponCode = coupon.code;
			discounts = [{ coupon: discount.id }];
		}

		const base = storeUrl();
		const session = await stripe.checkout.sessions.create({
			mode: "payment", payment_method_types: ["card"], line_items: lineItems,
			success_url: base + "/purchase-success?session_id={CHECKOUT_SESSION_ID}" + (guest ? "&guest=1" : ""),
			cancel_url: base + "/purchase-cancel",
			...(req.user?.email ? { customer_email: req.user.email } : {}),
			...(discounts ? { discounts } : {}), metadata,
		}, { idempotencyKey: "dd-" + hash((guest ? "guest" : metadata.userId) + ":" + key) });

		if (!session.url) throw new CheckoutError(502, "Stripe did not return a checkout link.");
		if (guest) {
			res.cookie(receiptCookie(session.id), key, {
				httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
				path: "/api/payments/guest", maxAge: 7 * 24 * 60 * 60 * 1000,
			});
		}
		return res.json({ id: session.id, url: session.url, totalAmount: session.amount_total / 100 });
	} catch (error) {
		return sendCheckoutError(res, "Creating checkout", error);
	}
}

function ownsReceipt(req, session) {
	if (!isStoreSession(session)) return false;
	if (session.metadata.kind !== "guest") {
		return Boolean(req.user && session.metadata.userId === String(req.user._id));
	}
	if (req.user) return false;
	const proof = req.cookies?.[receiptCookie(session.id)];
	if (!proof || !keyPattern.test(proof) || !/^[0-9a-f]{64}$/.test(session.metadata.guestProof || "")) return false;
	return timingSafeEqual(Buffer.from(hash("guest-receipt:" + proof), "hex"), Buffer.from(session.metadata.guestProof, "hex"));
}

export async function checkoutSuccess(req, res) {
	try {
		const id = req.body?.sessionId;
		if (typeof id !== "string" || !/^cs_[A-Za-z0-9_]+$/.test(id) || id.length > 255) {
			throw new CheckoutError(400, "Invalid checkout confirmation link.");
		}
		const session = await stripe.checkout.sessions.retrieve(id);
		if (!ownsReceipt(req, session)) throw new CheckoutError(403, "Open this receipt in the browser or account used to pay.");
		if (!isPaid(session)) return res.status(202).json({ success: false, paymentStatus: session.payment_status });
		const order = await fulfillPaidSession(session);
		return res.json(await receipt(order, session));
	} catch (error) {
		if (error.code === "resource_missing") return res.status(404).json({ message: "This checkout session could not be found." });
		return sendCheckoutError(res, "Confirming checkout", error);
	}
}

export async function paymentWebhook(req, res) {
	const secret = process.env.STRIPE_WEBHOOK_SECRET;
	if (!secret) return res.status(503).send("Webhook signing secret is not configured.");
	let event;
	try {
		event = stripe.webhooks.constructEvent(req.body, req.get("stripe-signature"), secret);
	} catch {
		return res.status(400).send("Invalid Stripe signature.");
	}
	if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) {
		const session = event.data.object;
		if (isStoreSession(session) && isPaid(session)) {
			try {
				await fulfillPaidSession(session);
			} catch (error) {
				console.error("Recording paid checkout", error.message);
				return res.status(500).send("Order recording will be retried.");
			}
		}
	}
	return res.json({ received: true });
}
