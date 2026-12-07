import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Instagram, LoaderCircle, MapPin } from "lucide-react";
import { checkoutKey, storefrontApi } from "./api";
import QuestionAssistant from "./components/QuestionAssistant";
import SiteHeader from "./components/SiteHeader";
import Toast from "./components/Toast";
import { databaseProductId, normalizeCart, normalizeProduct, normalizeProducts, randomRecommendations } from "./commerce";
import { editGuestItem, finishGuestCheckout, readGuestCart, rememberGuestCheckout } from "./guestCart";
import AboutPage from "./pages/AboutPage";
import AdminPage from "./pages/AdminPage";
import AuthPage from "./pages/AuthPage";
import CartPage from "./pages/CartPage";
import CatalogPage from "./pages/CatalogPage";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";
import OrderStatusPage from "./pages/OrderStatusPage";

function Footer() {
	return (
		<footer className="site-footer">
			<div className="footer-top page-container">
				<div className="footer-brand"><span className="brand-mark">D</span><span className="brand-name">DashDoor<span>.</span></span><p>Doors made simple for<br />homes and businesses.</p></div>
				<div className="footer-column"><p className="eyebrow">Explore</p><Link to="/shop">All doors</Link><Link to="/category/exterior">Exterior doors</Link><Link to="/category/commercial">Commercial</Link><Link to="/about">About DashDoor</Link></div>
				<div className="footer-column"><p className="eyebrow">Help</p><Link to="/about">Shipping & returns</Link><Link to="/about">Care guide</Link><a href="mailto:hello@dashdoor.example">Contact studio</a><Link to="/login">Account</Link></div>
				<div className="footer-contact"><p className="eyebrow">Talk to the team</p><a href="mailto:hello@dashdoor.example">hello@dashdoor.example <ArrowUpRight size={14} /></a><p><MapPin size={14} /> Serving homes nationwide</p><a href="https://instagram.com" target="_blank" rel="noreferrer"><Instagram size={15} /> @dashdoor.co</a></div>
			</div>
			<div className="footer-bottom page-container"><span>© 2026 DashDoor</span><span>Open better <span className="footer-dot">●</span></span><span>Privacy / Terms</span></div>
		</footer>
	);
}

function AdminAccess({ authReady, user, canAccessStudio, children }) {
	const location = useLocation();
	if (!authReady) {
		return <div className="page-container route-loading"><LoaderCircle className="spin" size={26} /><span>Checking admin access</span></div>;
	}
	if (!user) return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
	if (!canAccessStudio) return <Navigate to="/shop" replace />;
	return children;
}

function App() {
	const navigate = useNavigate();
	const location = useLocation();
	const [catalog, setCatalog] = useState([]);
	const [catalogLoading, setCatalogLoading] = useState(true);
	const [catalogError, setCatalogError] = useState("");
	const [user, setUser] = useState(null);
	const [authReady, setAuthReady] = useState(false);
	const [accountCart, setAccountCart] = useState([]);
	const [guestState, setGuestState] = useState(readGuestCart);
	const [coupon, setCoupon] = useState(null);
	const [giftCard, setGiftCard] = useState(null);
	const [giftCards, setGiftCards] = useState([]);
	const [analytics, setAnalytics] = useState(null);
	const [recommendations, setRecommendations] = useState([]);
	const [searchValue, setSearchValue] = useState("");
	const [toast, setToast] = useState(null);
	const [isCheckingOut, setIsCheckingOut] = useState(false);
	const toastTimer = useRef(null);
	const catalogRequest = useRef(0);
	const authGeneration = useRef(0);
	const cartRequest = useRef(0);
	const checkoutBusy = useRef(false);
	const checkoutRetry = useRef(null);

	const guestCart = useMemo(() => {
		const byId = new Map(catalog.map((product) => [product.id, product]));
		return guestState.items.flatMap(({ productId, quantity }) => {
			const product = byId.get(productId);
			return product ? [{ ...product, quantity }] : [];
		});
	}, [catalog, guestState]);
	const cart = !authReady ? [] : user ? accountCart : guestCart;
	const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
	const canAccessStudio = authReady && user?.role === "admin";

	const notify = useCallback((message, type = "success") => {
		window.clearTimeout(toastTimer.current);
		setToast({ message, type });
		toastTimer.current = window.setTimeout(() => setToast(null), 3600);
	}, []);
	useEffect(() => () => window.clearTimeout(toastTimer.current), []);

	const loadCatalog = useCallback(async () => {
		const request = ++catalogRequest.current;
		setCatalogLoading(true);
		setCatalogError("");
		try {
			const products = normalizeProducts(await storefrontApi.getProducts()).filter(databaseProductId);
			if (request === catalogRequest.current) setCatalog(products);
		} catch {
			if (request === catalogRequest.current) {
				setCatalog([]);
				setCatalogError("We couldn't load the store catalog. Please try again.");
			}
		} finally {
			if (request === catalogRequest.current) setCatalogLoading(false);
		}
	}, []);
	useEffect(() => {
		loadCatalog();
		return () => { catalogRequest.current += 1; };
	}, [loadCatalog]);

	const refreshAccountCart = useCallback(async (generation = authGeneration.current) => {
		const request = ++cartRequest.current;
		const items = normalizeCart(await storefrontApi.getCart()).filter(databaseProductId);
		if (generation === authGeneration.current && request === cartRequest.current) setAccountCart(items);
	}, []);

	const loadAccount = useCallback(async (generation) => {
		const [, result] = await Promise.allSettled([refreshAccountCart(generation), storefrontApi.getCoupon()]);
		if (generation !== authGeneration.current) return;
		const value = result.status === "fulfilled" ? result.value : null;
		setCoupon(value?.code ? value : null);
	}, [refreshAccountCart]);

	useEffect(() => {
		const generation = ++authGeneration.current;
		const restoreSession = async () => {
			try {
				const profile = await storefrontApi.getProfile();
				if (generation !== authGeneration.current) return;
				setUser(profile);
				if (profile) await loadAccount(generation);
			} catch (error) {
				if (generation === authGeneration.current && error.status !== 401 && error.status !== 403) {
					notify("We couldn't load your account. You can still browse and check out as a guest.", "error");
				}
			} finally {
				if (generation === authGeneration.current) setAuthReady(true);
			}
		};
		restoreSession();
		return () => { authGeneration.current += 1; };
	}, [loadAccount, notify]);

	useEffect(() => {
		const sync = () => setGuestState(readGuestCart());
		const resume = () => {
			sync();
			checkoutBusy.current = false;
			setIsCheckingOut(false);
		};
		window.addEventListener("storage", sync);
		window.addEventListener("pageshow", resume);
		return () => {
			window.removeEventListener("storage", sync);
			window.removeEventListener("pageshow", resume);
		};
	}, []);

	useEffect(() => {
		if (location.pathname !== "/cart" || !authReady) return;
		let active = true;
		const load = async () => {
			const rows = user ? accountCart : guestCart;
			try {
				const suggested = normalizeProducts(await storefrontApi.getRecommendations());
				const byId = new Map(catalog.map((product) => [product.id, product]));
				const inCart = new Set(rows.map((item) => item.id));
				const available = suggested.map((item) => byId.get(item.id)).filter((item) => item && !inCart.has(item.id));
				if (active) setRecommendations(available.length ? available : randomRecommendations(catalog, rows));
			} catch {
				if (active) setRecommendations(randomRecommendations(catalog, rows));
			}
		};
		load();
		return () => { active = false; };
	}, [accountCart, guestCart, authReady, catalog, location.pathname, user]);

	useEffect(() => {
		if (location.pathname !== "/admin" || !canAccessStudio) return;
		let active = true;
		Promise.allSettled([storefrontApi.getAnalytics(), storefrontApi.getGiftCards()]).then(([metrics, cards]) => {
			if (!active) return;
			if (metrics.status === "fulfilled") setAnalytics(metrics.value);
			else notify("Analytics could not be loaded.", "error");
			if (cards.status === "fulfilled") setGiftCards(cards.value?.giftCards || cards.value || []);
		});
		return () => { active = false; };
	}, [canAccessStudio, location.pathname, notify, user, catalog]);

	const addToCart = async (product) => {
		if (!authReady) return notify("Your cart is loading. Try again in a moment.");
		const id = databaseProductId(product);
		if (!id) return notify("This door is unavailable to order. Refresh the catalog.", "error");
		if (!user) {
			setGuestState(editGuestItem(id, (quantity) => quantity + 1));
		} else {
			const generation = authGeneration.current;
			try { await storefrontApi.addToCart(id); }
			catch (error) { return notify(error.message, "error"); }
			try { await refreshAccountCart(generation); }
			catch { return notify("Item added. Reload to see your updated cart.", "error"); }
		}
		notify(`${product.name} added to your cart.`);
	};

	const updateQuantity = async (id, quantity) => {
		if (!authReady || !Number.isSafeInteger(quantity) || quantity < 0) return;
		if (!user) {
			setGuestState(editGuestItem(id, () => quantity));
			return;
		}
		const generation = authGeneration.current;
		try {
			await storefrontApi.updateCartQuantity(id, quantity);
			await refreshAccountCart(generation);
		} catch (error) { notify(error.message, "error"); }
	};

	const removeFromCart = async (id) => {
		if (!authReady) return;
		if (!user) setGuestState(editGuestItem(id, () => 0));
		else {
			const generation = authGeneration.current;
			try {
				await storefrontApi.removeFromCart(id);
				await refreshAccountCart(generation);
			} catch (error) { return notify(error.message, "error"); }
		}
		notify("Product removed from your cart.");
	};

	const applyCoupon = async (code) => {
		if (!user) return;
		try {
			const validated = await storefrontApi.validateCoupon(code.trim().toUpperCase());
			setCoupon(validated);
			notify(`${validated.code || code} applied.`);
		} catch (error) { notify(error.message, "error"); }
	};

	const applyGiftCard = async (code) => {
		if (!user) return;
		try {
			const card = await storefrontApi.validateGiftCard(code.trim().toUpperCase());
			setGiftCard({ code: card.code, balance: Number(card.balance) });
			notify("Gift card applied.");
		} catch (error) { notify(error.message, "error"); }
	};

	const checkout = async () => {
		if (!authReady || checkoutBusy.current) return;
		if (!cart.length) return notify("Your cart is empty.", "error");
		checkoutBusy.current = true;
		setIsCheckingOut(true);
		const guest = !user;
		const products = cart.map((item) => ({ productId: databaseProductId(item), quantity: item.quantity }));
		const payload = { products, couponCode: guest ? null : coupon?.code, giftCardCode: guest ? null : giftCard?.code };
		const fingerprint = JSON.stringify([guest ? "guest" : user._id || user.id, payload]);
		try {
			if (checkoutRetry.current?.fingerprint !== fingerprint) {
				checkoutRetry.current = { fingerprint, key: checkoutKey() };
			}
			const session = await storefrontApi.createCheckoutSession(payload, { guest, key: checkoutRetry.current.key });
			if (!session?.id || !session.url) throw new Error("Stripe did not return a checkout link.");
			if (guest) setGuestState(rememberGuestCheckout(session.id, products));
			window.location.assign(session.url);
			checkoutRetry.current = null;
		} catch (error) {
			if (error.status >= 400 && error.status < 500) checkoutRetry.current = null;
			notify(error.message, "error");
			checkoutBusy.current = false;
			setIsCheckingOut(false);
		}
	};

	const handleSearch = (value, options = {}) => {
		setSearchValue(value);
		if (options.submit !== false) navigate(value.trim() ? `/search?q=${encodeURIComponent(value.trim())}` : "/shop");
	};

	const authenticate = async (form, isSignup, destination) => {
		if (isSignup && form.password !== form.confirmPassword) return notify("Passwords do not match.", "error");
		const generation = ++authGeneration.current;
		try {
			const account = await (isSignup ? storefrontApi.signup({ name: form.name, email: form.email, password: form.password })
				: storefrontApi.login({ email: form.email, password: form.password }));
			if (generation !== authGeneration.current) return;
			setUser(account);
			setAccountCart([]);
			setGiftCard(null);
			await loadAccount(generation);
			if (generation !== authGeneration.current) return;
			notify(isSignup ? "Welcome to DashDoor." : "Welcome back.");
			navigate(destination || "/shop");
		} catch (error) { notify(error.message, "error"); }
		finally { if (generation === authGeneration.current) setAuthReady(true); }
	};

	const logout = async () => {
		try {
			await storefrontApi.logout();
			authGeneration.current += 1;
			setUser(null);
			setAccountCart([]);
			setCoupon(null);
			setGiftCard(null);
			setGiftCards([]);
			setAnalytics(null);
			setGuestState(readGuestCart());
			navigate("/");
		} catch (error) { notify(error.message, "error"); }
	};

	const createProduct = async (product) => {
		try {
			const saved = normalizeProduct(await storefrontApi.createProduct(product));
			if (!databaseProductId(saved)) throw new Error("Missing saved product ID. Refresh the catalog.");
			setCatalog((current) => [saved, ...current]);
			notify(`${saved.name} added to the catalog.`);
			return saved;
		} catch (error) { notify(error.message, "error"); throw error; }
	};
	const deleteProduct = async (id, product) => {
		try {
			await storefrontApi.deleteProduct(id);
			setCatalog((current) => current.filter((row) => row.id !== id));
			setAccountCart((current) => current.filter((row) => row.id !== id));
			notify(`${product?.name || "Product"} removed from the catalog.`);
		} catch (error) { notify(error.message, "error"); throw error; }
	};
	const toggleFeaturedProduct = async (id) => {
		try {
			const saved = normalizeProduct(await storefrontApi.toggleFeaturedProduct(id));
			if (!databaseProductId(saved)) throw new Error("Missing updated product ID. Refresh the catalog.");
			setCatalog((current) => current.map((row) => row.id === id ? saved : row));
			notify("Featured products updated.");
		} catch (error) { notify(error.message, "error"); throw error; }
	};
	const issueGiftCard = async (payload) => {
		try {
			const issued = await storefrontApi.issueGiftCard(payload);
			setGiftCards((current) => [issued, ...current]);
			notify(`${issued.code} issued.`);
			return issued;
		} catch (error) { notify(error.message, "error"); throw error; }
	};

	const paymentVerified = useCallback((confirmation) => {
		if (confirmation.isGuest) setGuestState(finishGuestCheckout(confirmation.sessionId));
		else {
			setCoupon(null);
			setGiftCard(null);
			refreshAccountCart().catch(() => notify("Order confirmed. Reload to update your cart.", "error"));
		}
	}, [notify, refreshAccountCart]);

	return (
		<div className="app-shell">
			<SiteHeader cartCount={cartCount} user={user} searchValue={searchValue} onSearch={handleSearch} onLogout={logout} showAdmin={canAccessStudio} />
			<main className="site-main" key={location.pathname + location.search}>
				<Routes>
					<Route path="/" element={<HomePage products={catalog} onAdd={addToCart} />} />
					<Route path="/shop" element={<CatalogPage products={catalog} onAdd={addToCart} loading={catalogLoading} loadError={catalogError} onRetry={loadCatalog} />} />
					<Route path="/search" element={<CatalogPage products={catalog} onAdd={addToCart} loading={catalogLoading} loadError={catalogError} onRetry={loadCatalog} />} />
					<Route path="/category/:slug" element={<CatalogPage products={catalog} onAdd={addToCart} loading={catalogLoading} loadError={catalogError} onRetry={loadCatalog} />} />
					<Route path="/about" element={<AboutPage />} />
					<Route path="/cart" element={!authReady || (!user && catalogLoading)
						? <div className="page-container route-loading" role="status"><LoaderCircle className="spin" size={26} /> Loading your cart</div>
						: !user && catalogError ? <div className="page-container empty-state" role="alert"><p>{catalogError}</p><button type="button" className="button button-primary" onClick={loadCatalog}>Try again</button></div>
						: <CartPage isGuest={!user} onRemoveCoupon={() => setCoupon(null)} onRemoveGiftCard={() => setGiftCard(null)} cart={cart} recommendations={recommendations} coupon={user ? coupon : null} giftCard={user ? giftCard : null} onUpdateQuantity={updateQuantity} onRemove={removeFromCart} onApplyCoupon={applyCoupon} onApplyGiftCard={applyGiftCard} onCheckout={checkout} onAdd={addToCart} isCheckingOut={isCheckingOut} />} />
					<Route path="/login" element={<AuthPage mode="login" onAuthenticate={authenticate} />} />
					<Route path="/signup" element={<AuthPage mode="signup" onAuthenticate={authenticate} />} />
					<Route path="/admin" element={<AdminAccess authReady={authReady} user={user} canAccessStudio={canAccessStudio}><AdminPage products={catalog} onCreateProduct={createProduct} onDeleteProduct={deleteProduct} onToggleFeatured={toggleFeaturedProduct} analytics={analytics} onIssueGiftCard={issueGiftCard} giftCards={giftCards} isLive /></AdminAccess>} />
					<Route path="/purchase-success" element={<OrderStatusPage status="success" onVerified={paymentVerified}/>} />
					<Route path="/purchase-cancel" element={<OrderStatusPage status="cancel"/>} />
					<Route path="*" element={<NotFoundPage />} />
				</Routes>
			</main>
			<Footer />
			<QuestionAssistant products={catalog} cartCount={cartCount} />
			<Toast toast={toast} onDismiss={() => setToast(null)} />
		</div>
	);
}

export default App;
