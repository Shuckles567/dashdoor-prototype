import { useMemo, useState } from "react";
import { ArrowDownUp, ChevronDown, SlidersHorizontal } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { catalogCategories, categoryKey } from "../commerce";

function CatalogPage({ products, onAdd, loading = false, loadError = "", onRetry }) {
	const { slug } = useParams();
	const location = useLocation();
	const [sort, setSort] = useState("featured");
	const query = new URLSearchParams(location.search).get("q")?.trim() || "";
	const categories = useMemo(() => catalogCategories(products), [products]);
	const selected = categoryKey(slug);
	const category = categories.find((choice) => choice.slug === selected);
	const pieceCount = selected ? (category?.count ?? 0) : products.length;

	const visibleProducts = useMemo(() => {
		let filtered = products.filter((product) => {
			const matchesCategory = !selected || categoryKey(product.category) === selected;
			const searchable = `${product.name} ${product.categoryLabel} ${product.color}`.toLowerCase();
			return matchesCategory && (!query || searchable.includes(query.toLowerCase()));
		});

		if (sort === "price-low") filtered = [...filtered].sort((a, b) => a.price - b.price);
		if (sort === "price-high") filtered = [...filtered].sort((a, b) => b.price - a.price);
		if (sort === "name") filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
		return filtered;
	}, [products, query, selected, sort]);

	const title = query ? `Results for “${query}”` : (category?.name || (selected ? "Category" : "All pieces"));
	const description = query
		? `${visibleProducts.length} pieces matched your search.`
		: category?.description || "The complete DashDoor catalog, arranged to make door buying simple.";

	return (
		<div className="page-container catalog-page">
			<div className="catalog-header">
				<div>
					<div className="breadcrumb"><Link to="/">Home</Link><span>/</span><span>{category?.shortName || (query ? "Search" : "Shop")}</span></div>
					<p className="eyebrow">{pieceCount} {pieceCount === 1 ? "piece" : "pieces"}</p>
					<h1>{title}</h1>
					<p className="catalog-description">{description}</p>
				</div>
				<div className="catalog-header-note"><span>D</span><p>Clear options<br />for every opening.</p></div>
			</div>

			<div className="catalog-toolbar">
				<div className="catalog-filters">
					<span className="filter-label"><SlidersHorizontal size={15} /> Filter by</span>
					<Link className={!slug ? "filter-chip filter-chip-active" : "filter-chip"} to="/shop">All</Link>
					{categories.map((item) => (
						<Link key={item.slug} className={selected === item.slug ? "filter-chip filter-chip-active" : "filter-chip"} to={`/category/${encodeURIComponent(item.slug)}`} aria-current={selected === item.slug ? "page" : undefined}>
							{item.name}
						</Link>
					))}
				</div>
				<label className="sort-select"><ArrowDownUp size={15} /><span>Sort</span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products">
					<option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name</option>
				</select><ChevronDown size={14} /></label>
			</div>

			{loading ? (
				<p role="status" className="catalog-description">Loading the catalog…</p>
			) : loadError ? (
				<div className="empty-state" role="alert">
					<h2>Catalog unavailable.</h2><p>{loadError}</p>
					<button type="button" className="button button-primary" onClick={onRetry}>Try again</button>
				</div>
			) : visibleProducts.length ? (
				<div className="product-grid catalog-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}</div>
			) : (
				<div className="empty-state"><div className="empty-state-mark">W</div><h2>No pieces found.</h2><p>Try another search or browse the full collection.</p><Link to="/shop" className="button button-primary">View all pieces</Link></div>
			)}
		</div>
	);
}

export default CatalogPage;
