import Product from "../models/product.model.js";

function readProductId(value) {
	return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value)
		? value.toLowerCase()
		: null;
}

// Older carts used the row's _id to store the product ID.
function productIdOf(item) {
	return String(item.product?._id ?? item.product ?? item._id);
}

async function saveCart(user, res) {
	// A stale request should never overwrite a newer quantity or removal.
	user.increment();
	await user.save();
	return res.json(user.cartItems);
}

function cartError(res, action, error) {
	if (error.name === "VersionError") {
		return res.status(409).json({ message: "Your cart changed. Refresh it and try again." });
	}
	console.error(`Error in ${action} controller:`, error.message);
	return res.status(500).json({ message: "Server error" });
}

export const getCartProducts = async (req, res) => {
	try {
		const items = req.user.cartItems;
		const products = await Product.find({ _id: { $in: items.map(productIdOf) } });
		const byId = new Map(products.map((product) => [String(product._id), product]));
		const cart = [];
		for (const item of items) {
			const product = byId.get(productIdOf(item));
			if (product) cart.push({ ...product.toJSON(), id: String(product._id), quantity: item.quantity });
		}
		return res.json(cart);
	} catch (error) {
		return cartError(res, "getCartProducts", error);
	}
};

export const addToCart = async (req, res) => {
	try {
		const productId = readProductId(req.body?.productId);
		if (!productId) {
			return res.status(400).json({ message: "Choose a product from the live catalog." });
		}
		if (!(await Product.exists({ _id: productId }))) {
			return res.status(404).json({ message: "This product is no longer in the catalog." });
		}

		const user = req.user;
		const existing = user.cartItems.find((item) => productIdOf(item) === productId);
		if (existing) {
			existing.product = productId;
			existing.quantity += 1;
		} else {
			// Keep _id compatible with older consumers, and populate the schema's product reference.
			user.cartItems.push({ _id: productId, product: productId, quantity: 1 });
		}
		return await saveCart(user, res);
	} catch (error) {
		return cartError(res, "addToCart", error);
	}
};

export const removeAllFromCart = async (req, res) => {
	try {
		const user = req.user;
		if (req.body?.productId === undefined) {
			user.cartItems = [];
		} else {
			const productId = readProductId(req.body.productId);
			if (!productId) return res.status(400).json({ message: "Invalid product ID." });
			user.cartItems = user.cartItems.filter((item) => productIdOf(item) !== productId);
		}
		return await saveCart(user, res);
	} catch (error) {
		return cartError(res, "removeAllFromCart", error);
	}
};

export const updateQuantity = async (req, res) => {
	try {
		const productId = readProductId(req.params.id);
		const quantity = req.body?.quantity;
		if (!productId) return res.status(400).json({ message: "Invalid product ID." });
		if (!Number.isSafeInteger(quantity) || quantity < 0) {
			return res.status(400).json({ message: "Quantity must be a whole number of zero or more." });
		}

		const user = req.user;
		const existing = user.cartItems.find((item) => productIdOf(item) === productId);
		if (!existing) return res.status(404).json({ message: "Product not found in the cart." });
		if (quantity === 0) {
			user.cartItems = user.cartItems.filter((item) => productIdOf(item) !== productId);
		} else {
			existing.product = productId;
			existing.quantity = quantity;
		}
		return await saveCart(user, res);
	} catch (error) {
		return cartError(res, "updateQuantity", error);
	}
};
