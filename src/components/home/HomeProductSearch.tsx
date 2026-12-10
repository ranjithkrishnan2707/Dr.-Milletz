"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import type { Category, Product } from "@/types/ecommerce";

interface HomeProductSearchProps {
  categories: Category[];
  products: Product[];
}

export function HomeProductSearch({
  categories,
  products,
}: HomeProductSearchProps) {
  const [query, setQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const normalizedQuery = query.trim().toLowerCase();

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !searchContainerRef.current?.contains(event.target)
      ) {
        setSuggestionsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const filteredGroups = useMemo(() => {
    return categories
      .map((category) => {
        const categoryProducts = products.filter(
          (product) => product.category_id === category.id
        );

        if (!normalizedQuery) {
          return categoryProducts.length > 0
            ? { category, products: categoryProducts }
            : null;
        }

        const categoryMatches = [
          category.name,
          category.slug.replace(/-/g, " "),
          category.description ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);

        if (categoryMatches) {
          return { category, products: categoryProducts };
        }

        const matchingProducts = categoryProducts.filter((product) =>
          [
            product.name,
            product.short_description,
            product.description,
            product.ingredients,
          ]
            .join(" ")
            .toLowerCase()
            .includes(normalizedQuery)
        );

        return matchingProducts.length > 0
          ? { category, products: matchingProducts }
          : null;
      })
      .filter((group) => group !== null);
  }, [categories, normalizedQuery, products]);

  const matchingProductCount = filteredGroups.reduce(
    (count, group) => count + group.products.length,
    0
  );
  const productSuggestions = filteredGroups.flatMap(({ category, products }) =>
    products.map((product) => ({ category, product }))
  );
  const visibleSuggestions = productSuggestions.slice(0, 6);
  const showSuggestions = suggestionsOpen && Boolean(normalizedQuery);

  return (
    <>
      <section
        role="search"
        aria-label="Search products and categories"
        className="border-b border-beige-border bg-warm-ivory py-6 sm:py-8"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <label
            htmlFor="homepage-product-search"
            className="mb-2 block text-sm font-semibold text-dark-green"
          >
            Search products or categories
          </label>
          <div
            ref={searchContainerRef}
            className="relative max-w-2xl"
            onBlur={(event) => {
              const nextTarget = event.relatedTarget;
              if (
                !(nextTarget instanceof Node) ||
                !event.currentTarget.contains(nextTarget)
              ) {
                setSuggestionsOpen(false);
              }
            }}
          >
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-dark-green/55"
            />
            <input
              id="homepage-product-search"
              type="text"
              role="searchbox"
              inputMode="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSuggestionsOpen(Boolean(event.target.value.trim()));
              }}
              onFocus={() => setSuggestionsOpen(Boolean(normalizedQuery))}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSuggestionsOpen(false);
              }}
              aria-controls={
                showSuggestions ? "homepage-product-suggestions" : undefined
              }
              placeholder="Try a product name, ingredient, or category"
              className="w-full appearance-none rounded-full border border-beige-border bg-card-white py-3 pl-12 pr-12 text-sm text-dark-green shadow-xs outline-none transition focus:border-muted-gold focus:ring-2 focus:ring-muted-gold/30"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  setSuggestionsOpen(false);
                }}
                className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-dark-green/65 transition hover:bg-natural-beige hover:text-dark-green"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
            {showSuggestions && (
              <div
                id="homepage-product-suggestions"
                role="region"
                aria-label="Product suggestions"
                className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-beige-border bg-card-white shadow-lg"
              >
                {visibleSuggestions.length > 0 ? (
                  <>
                    <ul className="max-h-80 overflow-y-auto py-1">
                      {visibleSuggestions.map(({ category, product }) => {
                        const variant =
                          product.variants.find((item) => item.is_default) ??
                          product.variants[0];

                        return (
                          <li key={product.id}>
                            <Link
                              href={`/products/${product.slug}`}
                              onClick={() => setSuggestionsOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-natural-beige focus-visible:bg-natural-beige focus-visible:outline-none"
                            >
                              <Image
                                src={
                                  product.images[0] ||
                                  "/images/dr-milletz-logo.jpg"
                                }
                                alt=""
                                width={48}
                                height={48}
                                className="h-12 w-12 shrink-0 rounded-lg border border-beige-border object-cover"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-dark-green">
                                  {product.name}
                                </span>
                                <span className="block truncate text-xs text-dark-green/65">
                                  {category.name}
                                </span>
                              </span>
                              {variant && (
                                <span className="shrink-0 text-sm font-semibold text-muted-gold-dark">
                                  ₹{variant.discounted_price_inr.toFixed(0)}
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                    {productSuggestions.length > visibleSuggestions.length && (
                      <p className="border-t border-beige-border px-4 py-2 text-xs text-dark-green/65">
                        Showing {visibleSuggestions.length} of{" "}
                        {productSuggestions.length} matching products
                      </p>
                    )}
                  </>
                ) : (
                  <p className="px-4 py-3 text-sm text-dark-green/70">
                    No matching products found.
                  </p>
                )}
              </div>
            )}
          </div>
          {normalizedQuery && (
            <p aria-live="polite" className="mt-3 text-sm text-dark-green/70">
              Showing {matchingProductCount} product
              {matchingProductCount === 1 ? "" : "s"} in {filteredGroups.length}{" "}
              categor{filteredGroups.length === 1 ? "y" : "ies"}.
            </p>
          )}
        </div>
      </section>

      {normalizedQuery && filteredGroups.length === 0 ? (
        <section
          aria-live="polite"
          className="border-b border-beige-border bg-warm-ivory py-12"
        >
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-serif text-xl font-bold text-dark-green">
              No matching products or categories
            </h2>
            <p className="mt-2 text-sm text-dark-green/70">
              Try another product name, ingredient, or category.
            </p>
          </div>
        </section>
      ) : (
        filteredGroups.map(({ category, products: categoryProducts }) => (
          <section
            key={category.id}
            aria-labelledby={`category-${category.slug}-heading`}
            className="border-b border-beige-border bg-warm-ivory py-10 sm:py-14"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:mb-8 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                    Shop by Category
                  </p>
                  <h2
                    id={`category-${category.slug}-heading`}
                    className="mt-1 font-serif text-2xl font-bold text-dark-green sm:text-3xl"
                  >
                    {category.name}
                  </h2>
                </div>
              </div>

              {categoryProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                  {categoryProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-dark-green/70">
                  No products are currently listed in this category.
                </p>
              )}
            </div>
          </section>
        ))
      )}
    </>
  );
}
