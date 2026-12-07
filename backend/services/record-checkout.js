import { createHash } from "node:crypto";
import Coupon from "../models/coupon.model.js";
import Order from "../models/order.model.js";
import User from "../models/user.model.js";
import { stripe } from "../lib/stripe.js";
import { isProductId } from "./checkout-products.js";

export function isPaid(session) {
	return session.status === "complete" && (session.payment_status === "paid" ||
		(session.payment_status === "no_payment_required" && session.amount_total === 0));
}

export function isStoreSession(session) {
	if (session.mode !== "payment" || !session.metadata) return false;
	const { store, kind, userId, guestProof, products } = session.metadata;
	if (store === "dashdoor-v2") {
		return (kind === "guest" && /^[0-9a-f]{64}$/.test(guestProof || "")) ||
			(kind === "account" && isProductId(userId));
	}
	return isProductId(userId) && typeof products === "string";
}

async function purchasedProducts(session) {
	// Older signed-in sessions stored their immutable line snapshot in Stripe metadata.
	if (session.metadata.store !== "dashdoor-v2") {
		const lines = JSON.parse(session.metadata.products);
		return lines.map((line) => ({ product: line.id, quantity: line.quantity, price: line.price }));
	}
	const lines = await stripe.checkout.sessions.listLineItems(session.id, {
		limit: 100,
		expand: ["data.price.product"],
	});
	if (lines.has_more || !lines.data.length) throw new Error("Incomplete Stripe line items");
	return lines.data.map((line) => {
		const product = line.price?.product?.metadata?.productId;
		if (!isProductId(product) || !Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
			!Number.isSafeInteger(line.price.unit_amount) || line.price.unit_amount < 0 || line.currency !== "usd") {
			throw new Error("Stripe line item did not match the store's saved product and price");
		}
		return { product, quantity: line.quantity, price: line.price.unit_amount / 100 };
	});
}

async function recordOrder(session) {
	const prior = await Order.findOne({ stripeSessionId: session.id });
	if (prior) return prior;
	const isGuest = session.metadata.kind === "guest";
	const order = {
		stripeSessionId: session.id,
		isGuest,
		...(isGuest ? { guestEmail: session.customer_details?.email || undefined } : { user: session.metadata.userId }),
		totalAmount: session.amount_total / 100,
		products: await purchasedProducts(session),
	};
	try {
		return await Order.create(order);
	} catch (error) {
		// The browser and webhook can reach this insert at the same time.
		if (error.code !== 11000) throw error;
		const existing = await Order.findOne({ stripeSessionId: session.id });
		if (!existing) throw error;
		return existing;
	}
}

async function settleAccountCart(order) {
	// Compare-and-save applies the purchase to the latest account cart exactly once.
	for (let attempt = 0; attempt < 3; attempt += 1) {
		const buyer = await User.findOne({ _id: order.user, settledCartOrders: { $ne: order._id } })
			.select("+settledCartOrders");
		if (!buyer) return;
		const purchased = new Map(order.products.map((row) => [String(row.product), row.quantity]));
		for (const row of buyer.cartItems) {
			const key = String(row.product?._id ?? row.product ?? row._id);
			const quantity = Math.min(row.quantity, purchased.get(key) || 0);
			row.quantity -= quantity;
			purchased.set(key, (purchased.get(key) || 0) - quantity);
		}
		buyer.cartItems = buyer.cartItems.filter((row) => row.quantity > 0);
		buyer.settledCartOrders.push(order._id);
		buyer.increment();
		try {
			await buyer.save();
			return;
		} catch (error) {
			if (error.name !== "VersionError" || attempt === 2) throw error;
		}
	}
}

function rewardFor(order) {
	// The order ID gives every retry the same coupon code.
	const code = "GIFT" + createHash("sha256").update(String(order._id)).digest("hex").slice(0, 16).toUpperCase();
	return { code, discountPercentage: 10 };
}

async function recordReward(order) {
	const reward = rewardFor(order);
	const expirationDate = new Date(order.createdAt.getTime() + 30 * 24 * 60 * 60 * 1000);
	const values = { ...reward, expirationDate, isActive: true };
	// Keep one coupon per account, as in the original store. The expiration watermark
	// keeps delayed callbacks from replacing a more recent reward or reactivating this one.
	await Coupon.updateOne({
		userId: order.user,
		code: { $ne: reward.code },
		$or: [{ expirationDate: { $lt: expirationDate } }, { expirationDate: { $exists: false } }],
	}, { $set: values });
	await Coupon.updateOne({ userId: order.user }, { $setOnInsert: { userId: order.user, ...values } }, { upsert: true });
}

export async function fulfillPaidSession(session) {
	if (!isStoreSession(session) || !isPaid(session)) throw new Error("Session is not a completed store purchase");
	const order = await recordOrder(session);
	if (order.isGuest) return order;

	const used = session.metadata.couponCode;
	if (!order.accountSettled) {
		if (used) await Coupon.updateOne({ userId: order.user, code: used, isActive: true }, { $set: { isActive: false } });
		if (session.metadata.store === "dashdoor-v2") {
			await settleAccountCart(order);
			if (session.amount_subtotal > 20000) await recordReward(order);
		}
		await Order.updateOne({ _id: order._id }, { $set: { accountSettled: true } });
	}
	return order;
}

export async function receipt(order, session) {
	const result = {
		success: true, paymentStatus: "paid", orderId: String(order._id), sessionId: session.id,
		isGuest: Boolean(order.isGuest), testMode: !session.livemode,
	};
	if (!order.isGuest && session.metadata.store === "dashdoor-v2" && session.amount_subtotal > 20000) {
		const reward = rewardFor(order);
		if (await Coupon.exists({ userId: order.user, code: reward.code, isActive: true, expirationDate: { $gt: new Date() } })) {
			result.rewardCoupon = reward;
		}
	}
	return result;
}
