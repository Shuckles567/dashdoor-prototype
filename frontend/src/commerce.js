import { categories } from "./data";

const categoryMap = Object.fromEntries(categories.map((category) => [category.slug, category]));

function slugFor(value) {
	return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const categoryAliases = new Map();
for (const category of categories) {
	for (const name of [category.slug, category.name, category.shortName,
		category.slug + " door", category.slug + " doors", category.name.replace(/s$/, "")]) {
		categoryAliases.set(slugFor(name), category.slug);
	}
}

export function categoryKey(value) {
	const slug = slugFor(value);
	return categoryAliases.get(slug) || slug;
}

export function catalogCategories(products) {
	const choices = new Map(categories.map((category) => [category.slug, { ...category, count: 0 }]));
	for (const product of products) {
		const slug = categoryKey(product.category);
		if (!slug) continue;
		if (!choices.has(slug)) {
			const name = slug.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
			choices.set(slug, { slug, shortName: name, name, count: 0 });
		}
		choices.get(slug).count += 1;
	}
	return [...choices.values()];
}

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
	const category = categoryMap[categoryKey(product.category)] || {};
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
