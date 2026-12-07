// A guest cart stores IDs and quantities only. Displayed products always come from the live catalog.
const storageKey = "dashdoor-guest-cart-v1";
let memory = { items: [], pending: {} };
let memoryOnly = false;
const validId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const validLine = (line) => validId(line?.productId) && Number.isSafeInteger(line.quantity) && line.quantity > 0;

export function readGuestCart() {
	if (memoryOnly) return memory;
	try {
		const stored = window.localStorage.getItem(storageKey);
		if (!stored) {
			memory = { items: [], pending: {} };
			return memory;
		}
		const data = JSON.parse(stored);
		const pending = {};
		for (const [id, entry] of Object.entries(data?.pending || {})) {
			if (/^cs_[A-Za-z0-9_]+$/.test(id) && Array.isArray(entry?.items) &&
				entry.createdAt > Date.now() - 7 * 86400000) {
				pending[id] = { createdAt: entry.createdAt, items: entry.items.filter(validLine) };
			}
		}
		memory = { items: Array.isArray(data?.items) ? data.items.filter(validLine) : [], pending };
	} catch { /* Storage may be unavailable in a private browser session. */ }
	return memory;
}

function save(data) {
	memory = data;
	try { window.localStorage.setItem(storageKey, JSON.stringify(data)); }
	catch { memoryOnly = true; }
	return data;
}

export function editGuestItem(productId, nextQuantity) {
	const data = readGuestCart();
	if (!validId(productId)) return data;
	const old = data.items.find((line) => line.productId === productId);
	const quantity = nextQuantity(old?.quantity || 0);
	if (!Number.isSafeInteger(quantity) || quantity < 0) return data;
	const items = data.items.filter((line) => line.productId !== productId);
	if (quantity) {
		if (old) return save({ ...data, items: data.items.map((line) => line === old ? { productId, quantity } : line) });
		items.push({ productId, quantity });
	}
	return save({ ...data, items });
}

export function rememberGuestCheckout(sessionId, lines) {
	const data = readGuestCart();
	return save({ ...data, pending: { ...data.pending, [sessionId]: { items: lines, createdAt: Date.now() } } });
}

export function finishGuestCheckout(sessionId) {
	const data = readGuestCart();
	const entry = data.pending[sessionId];
	if (!entry) return data;
	const bought = new Map(entry.items.map((row) => [row.productId, row.quantity]));
	const items = data.items.map((row) => ({ ...row, quantity: row.quantity - (bought.get(row.productId) || 0) }))
		.filter((row) => row.quantity > 0);
	const pending = { ...data.pending };
	delete pending[sessionId];
	return save({ items, pending });
}
