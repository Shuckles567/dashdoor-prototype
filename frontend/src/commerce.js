import { categories } from "./data";

const categoryMap = Object.fromEntries(categories.map((category) => [category.slug, category]));

export function unwrapProducts(payload) {
	if (Array.isArray(payload)) return payload;
	if (Array.isArray(payload?.products)) return payload.products;
	return [];
}

export function databaseProductId(product) {
	for (const value of [product?._id, product?.id]) {
		if (typeof value === "string" && /^[a-f0-9]{24}$/i.test(value)) return value.toLowerCase();
	}
	return null;
}

export function normalizeProduct(product) {
	const category = categoryMap[product.category] || {};
	const mongoId = databaseProductId(product);
	return {
		...product,
		id: mongoId || product.id || product._id,
		_id: mongoId || product._id || product.id,
		categoryLabel: product.categoryLabel || category.name || product.category || "Doors",
		color: product.color || "Made to order",
		image: product.image || category.image || "/door-exterior.svg",
		badge: product.badge || (product.isFeatured ? "Featured" : ""),
		price: Number(product.price || 0),
		isFeatured: Boolean(product.isFeatured ?? product.badge),
	};
}

export function normalizeProducts(payload) {
	return unwrapProducts(payload).map(normalizeProduct).filter((product) => product.id);
}

export function normalizeCart(payload) {
	const items = Array.isArray(payload) ? payload : payload?.items || payload?.cart || [];
	return items.map((item) => normalizeProduct({ ...(item.product || item), quantity: item.quantity || 1 }));
}

export function randomRecommendations(products, cart = [], count = 4) {
	const cartIds = new Set(cart.map((item) => item.id));
	return products
		.filter((product) => !cartIds.has(product.id))
		.map((product) => ({ product, rank: Math.random() }))
		.sort((a, b) => a.rank - b.rank)
		.slice(0, count)
		.map(({ product }) => product);
}

export function createDemoAnalytics(products) {
	const dailySalesData = [
		["Mon", 8, 4280],
		["Tue", 11, 6940],
		["Wed", 9, 5820],
		["Thu", 15, 9760],
		["Fri", 13, 8410],
		["Sat", 19, 12840],
		["Sun", 17, 11220],
	].map(([date, sales, revenue]) => ({ date, sales, revenue }));

	return {
		analyticsData: {
			users: 1284,
			products: products.length,
			totalSales: dailySalesData.reduce((sum, day) => sum + day.sales, 0),
			totalRevenue: dailySalesData.reduce((sum, day) => sum + day.revenue, 0),
		},
		dailySalesData,
	};
}
