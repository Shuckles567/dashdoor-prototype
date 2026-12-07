import Product from "../models/product.model.js";

export async function getStorefrontCatalog(req, res) {
	try {
		const products = await Product.find({})
			.select("name description price image category categoryLabel color badge isFeatured")
			.lean();
		return res.json({ products });
	} catch (error) {
		console.error("Loading the storefront catalog", error.message);
		return res.status(503).json({ message: "The store catalog could not be loaded. Please try again." });
	}
}
