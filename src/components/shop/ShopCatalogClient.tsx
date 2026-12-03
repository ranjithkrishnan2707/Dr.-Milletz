"use client";

import { useState, useEffect, useCallback } from "react";
import { Filter, Search } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import { QuickViewModal } from "@/components/shop/QuickViewModal";
import type { Category, Product } from "@/types/ecommerce";

interface ShopCatalogClientProps {
  initialProducts: Product[];
  initialTotal: number;
  categories: Category[];
  dbConnected: boolean;
  initialFilters: {
    category: string;
    search: string;
    bestSeller: boolean;
    newArrival: boolean;
    healthMix: boolean;
    sort: string;
  };
}

export function ShopCatalogClient({
  initialProducts,
  initialTotal,
  categories,
  dbConnected,
  initialFilters,
}: ShopCatalogClientProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [category, setCategory] = useState(initialFilters.category || "all");
  const [search, setSearch] = useState(initialFilters.search || "");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [bestSeller, setBestSeller] = useState(initialFilters.bestSeller);
  const [newArrival, setNewArrival] = useState(initialFilters.newArrival);
  const [sort, setSort] = useState(initialFilters.sort || "newest");
  const [page, setPage] = useState(1);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );

  const limit = 12;

  const fetchCatalog = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setCatalogError(null);
      try {
        const params = new URLSearchParams();
        if (category !== "all") params.set("category", category);
        else params.set("all", "true");
        if (search.trim()) params.set("search", search.trim());
        if (maxPrice) params.set("maxPrice", maxPrice);
        if (inStockOnly) params.set("inStock", "true");
        if (bestSeller) params.set("bestSeller", "true");
        if (newArrival) params.set("newArrival", "true");
        if (sort) params.set("sort", sort);
        params.set("page", String(targetPage));
        params.set("limit", String(limit));

        const res = await fetch(`/api/products?${params.toString()}`);
        const data = (await res.json()) as {
          products?: Product[];
          total?: number;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Unable to load products.");
        }
        setProducts(data.products ?? []);
        setTotal(data.total ?? 0);
        setCatalogError(null);
      } catch (error) {
        setCatalogError(
          error instanceof Error ? error.message : "Unable to load products."
        );
      } finally {
        setLoading(false);
      }
    },
    [category, search, maxPrice, inStockOnly, bestSeller, newArrival, sort]
  );

  useEffect(() => {
    void Promise.resolve().then(() => fetchCatalog(page));
  }, [fetchCatalog, page]);

  const totalPages =
    category === "all" ? 1 : Math.max(1, Math.ceil(total / limit));
  const selectedCategory = categories.find((item) => item.slug === category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-beige-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
          {category === "all" ? "Dr. Milletz Store" : "Shop by Category"}
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-dark-green sm:text-4xl">
          {category === "all"
            ? "Product Catalogue"
            : selectedCategory?.name ?? "Products"}
        </h1>
        {category === "all" ? (
          <p className="mt-2 text-sm text-dark-green/75">
            Explore homemade health mixes, millet staples, malts, and spice
            blends.
          </p>
        ) : selectedCategory?.description ? (
          <p className="mt-2 text-sm text-dark-green/75">
            {selectedCategory.description}
          </p>
        ) : null}
      </div>

      {!dbConnected && (
        <div className="mb-6 rounded-2xl border border-muted-gold/50 bg-muted-gold-soft p-4 text-sm text-dark-green">
          Connect MongoDB in <code className="font-mono">.env.local</code>{" "}
          to browse your live product database.
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="space-y-6 rounded-2xl border border-beige-border bg-card-white p-5 lg:col-span-3 lg:h-fit">
          <div className="flex items-center gap-2 border-b border-natural-beige pb-3">
            <Filter className="h-4 w-4 text-deep-green" />
            <h2 className="font-serif text-lg font-bold text-dark-green">
              Filters
            </h2>
          </div>

          <div>
            <label
              htmlFor="catalog-search"
              className="text-xs font-semibold uppercase tracking-wider text-dark-green/75"
            >
              Search
            </label>
            <div className="relative mt-1.5">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-dark-green/45" />
              <input
                id="catalog-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search products..."
                className="w-full rounded-xl border border-beige-border bg-warm-ivory/40 py-2 pl-9 pr-3 text-sm text-dark-green focus:border-deep-green focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-dark-green/75">
              Category
            </p>
            <div className="mt-2 space-y-1.5 text-sm">
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  setCategory("all");
                }}
                className={`block w-full rounded-lg px-3 py-1.5 text-left ${
                  category === "all"
                    ? "bg-deep-green font-semibold text-warm-ivory"
                    : "text-dark-green hover:bg-natural-beige/60"
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setCategory(cat.slug);
                  }}
                  className={`block w-full rounded-lg px-3 py-1.5 text-left ${
                    category === cat.slug
                      ? "bg-deep-green font-semibold text-warm-ivory"
                      : "text-dark-green hover:bg-natural-beige/60"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="max-price"
              className="text-xs font-semibold uppercase tracking-wider text-dark-green/75"
            >
              Max Price (INR)
            </label>
            <select
              id="max-price"
              value={maxPrice}
              onChange={(e) => {
                setPage(1);
                setMaxPrice(e.target.value);
              }}
              className="mt-1.5 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3 py-2 text-sm text-dark-green"
            >
              <option value="">Any Price</option>
              <option value="250">Under ₹250</option>
              <option value="500">Under ₹500</option>
              <option value="1000">Under ₹1000</option>
            </select>
          </div>

          <div className="space-y-2.5 border-t border-natural-beige pt-4 text-sm text-dark-green">
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setPage(1);
                  setInStockOnly(e.target.checked);
                }}
                className="rounded accent-deep-green"
              />
              <span>In Stock Only</span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={bestSeller}
                onChange={(e) => {
                  setPage(1);
                  setBestSeller(e.target.checked);
                }}
                className="rounded accent-deep-green"
              />
              <span>Best Sellers</span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={newArrival}
                onChange={(e) => {
                  setPage(1);
                  setNewArrival(e.target.checked);
                }}
                className="rounded accent-deep-green"
              />
              <span>New Arrivals</span>
            </label>
          </div>
        </aside>

        <div className="lg:col-span-9">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-beige-border bg-card-white px-4 py-3">
            <p className="text-sm text-dark-green/80">
              Showing <span className="font-bold">{products.length}</span> of{" "}
              <span className="font-bold">{total}</span> products
            </p>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-semibold">
                Sort by:
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => {
                  setPage(1);
                  setSort(e.target.value);
                }}
                className="rounded-lg border border-beige-border bg-warm-ivory px-3 py-1.5 text-sm text-dark-green"
              >
                <option value="newest">Newest</option>
                <option value="popularity">Popularity</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {catalogError ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
              <p className="text-sm text-red-700">{catalogError}</p>
              <button
                type="button"
                onClick={() => fetchCatalog(page)}
                disabled={loading}
                className="mt-4 rounded-full border border-red-300 px-4 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"
              >
                {loading ? "Retrying..." : "Try Again"}
              </button>
            </div>
          ) : loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 animate-pulse rounded-2xl border border-beige-border bg-natural-beige/50"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-beige-border bg-card-white p-10 text-center">
              <p className="font-serif text-xl font-bold text-dark-green">
                No matching products found
              </p>
              <p className="mt-2 text-sm text-dark-green/70">
                Adjust your filters or add products in the Admin Dashboard.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-beige-border bg-card-white px-4 py-2 text-xs font-semibold text-dark-green disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-3 text-xs font-semibold text-dark-green">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-full border border-beige-border bg-card-white px-4 py-2 text-xs font-semibold text-dark-green disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
