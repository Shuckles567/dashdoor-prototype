import Product from "../models/product.model.js";

export class CheckoutError extends Error {
	constructor(status, message) {
		super(message);
		this.status = status;
	}
}

export const isProductId = (value) => typeof value === "string" && /^[0-9a-f]{24}$/i.test(value);

export async function pricedLineItems(requested) {
	if (!Array.isArray(requested) || !requested.length) {
		throw new CheckoutError(400, "Your cart is empty.");
	}

	const quantities = new Map();
	for (const row of requested) {
		const id = row?.productId ?? row?._id ?? row?.id;
		const quantity = row?.quantity ?? 1;
		if (!isProductId(id) || !Number.isSafeInteger(quantity) || quantity < 1) {
			throw new CheckoutError(400, "Refresh your cart and choose a valid door and quantity.");
		}
		const key = id.toLowerCase();
		const count = (quantities.get(key) || 0) + quantity;
		if (!Number.isSafeInteger(count)) throw new CheckoutError(400, "That quantity is too large.");
		quantities.set(key, count);
	}
	if (quantities.size > 100) throw new CheckoutError(400, "Checkout supports up to 100 different items per order.");
	const products = await Product.find({ _id: { $in: [...quantities.keys()] } }).select("name price").lean();
	const byId = new Map(products.map((product) => [String(product._id), product]));
	return [...quantities].map(([id, quantity]) => {
		const product = byId.get(id);
		if (!product) throw new CheckoutError(409, "A product in your cart is no longer available. Refresh your cart.");
		const cents = Math.round(product.price * 100);
		if (!product.name || product.price == null || !Number.isSafeInteger(cents) || cents < 0) {
			throw new CheckoutError(409, "One of these products is missing a valid catalog price or name.");
		}
		return {
			price_data: {
				currency: "usd",
				unit_amount: cents,
				product_data: { name: product.name, metadata: { productId: id } },
			},
			quantity,
		};
	});
}
