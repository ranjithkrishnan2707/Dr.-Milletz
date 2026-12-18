"use client";

import { useMemo, useState, useEffect, useRef, type FC } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useCart } from "@/components/providers/CartProvider";
import { formatCategoryName } from "@/lib/format-category-name";
import type { Category, Product } from "@/types/ecommerce";

interface SiteHeaderProps {
  categories?: Category[];
  products?: Product[];
}

export const SiteHeader: FC<SiteHeaderProps> = ({
  categories = [],
  products = [],
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { itemCount, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const desktopCategoriesRef = useRef<HTMLDivElement>(null);
  const mobileCategoriesRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  const searchMatches = useMemo(() => {
    if (!normalizedSearchQuery) return [];
    return products
      .filter((product) =>
        [
          product.name,
          product.short_description,
          product.description,
          product.ingredients,
          product.category?.name ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearchQuery)
      )
      .slice(0, 8);
  }, [normalizedSearchQuery, products]);

  function handleBack() {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setCategoriesOpen(false);
        setSearchOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node)) return;
      if (
        desktopCategoriesRef.current?.contains(e.target) ||
        mobileCategoriesRef.current?.contains(e.target) ||
        searchRef.current?.contains(e.target)
      ) {
        return;
      }
      setCategoriesOpen(false);
      setSearchOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <header className="premium-header sticky top-0 z-40 border-b border-muted-gold/35 text-warm-ivory shadow-[0_10px_30px_rgba(9,31,23,0.16)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1 sm:gap-4 sm:px-6 sm:py-1.5 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex rounded-lg p-1.5 text-warm-ivory hover:bg-white/10 xl:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {pathname !== "/" && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back to previous page"
              title="Back"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-warm-ivory/20 text-warm-ivory transition-colors hover:border-muted-gold hover:text-muted-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-muted-gold"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            </button>
          )}

          <Link
            href="/"
            aria-label="Dr. Milletz Home"
            className="inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-muted-gold"
          >
            <BrandLogo variant="header" priority />
          </Link>
        </div>

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-5 xl:flex"
        >
          <Link
            href="/"
            className="text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
          >
            Home
          </Link>
          <div ref={desktopCategoriesRef} className="relative">
            <button
              type="button"
              onClick={() => setCategoriesOpen((open) => !open)}
              aria-expanded={categoriesOpen}
              aria-controls="desktop-categories-menu"
              className="inline-flex items-center gap-1 text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
            >
              Categories
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 transition-transform ${categoriesOpen ? "rotate-180" : ""}`}
              />
            </button>
            {categoriesOpen && (
              <div
                id="desktop-categories-menu"
                className="absolute left-0 top-full z-50 mt-3 max-h-[min(70vh,28rem)] w-64 overflow-y-auto rounded-xl border border-muted-gold/30 bg-dark-forest p-2 shadow-xl"
              >
                <Link
                  href="/#category-slider-heading"
                  onClick={() => setCategoriesOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-semibold text-muted-gold hover:bg-white/10"
                >
                  Browse Categories
                </Link>
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/categories/${category.slug}`}
                    onClick={() => setCategoriesOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-warm-ivory/90 hover:bg-white/10 hover:text-muted-gold"
                  >
                    {formatCategoryName(category.name)}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Link
            href="/track-order"
            className="text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
          >
            Track Order
          </Link>
          <Link
            href="/about"
            className="text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
          >
            About Us
          </Link>
          <Link
            href="/contact"
            className="text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
          >
            Contact Us
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setSearchOpen((open) => !open)}
            aria-label="Search products and categories"
            title="Search"
            aria-expanded={searchOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-warm-ivory transition-colors hover:bg-white/10 hover:text-muted-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-muted-gold"
          >
            <Search aria-hidden="true" className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open shopping cart"
            className="premium-gold-button relative inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-muted-gold/50 transition-all hover:-translate-y-px"
          >
            <ShoppingBag className="h-4 w-4 text-muted-gold" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted-gold px-1.5 text-[11px] font-bold text-dark-forest">
              {itemCount}
            </span>
          </button>
        </div>
      </div>

      {searchOpen && (
        <div
          ref={searchRef}
          role="search"
          aria-label="Header product search"
          className="absolute left-0 right-0 top-full border-t border-muted-gold/20 bg-dark-forest px-3 py-3 shadow-[0_18px_38px_rgba(9,31,23,0.28)] sm:px-6"
        >
          <div className="mx-auto max-w-2xl">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-dark-green/55"
              />
              <input
                autoFocus
                type="search"
                role="searchbox"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search products or categories"
                className="w-full rounded-full border border-muted-gold/40 bg-white py-3 pl-12 pr-11 text-sm text-dark-green shadow-lg outline-none focus:border-muted-gold focus:ring-4 focus:ring-muted-gold/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-dark-green/65 hover:bg-natural-beige"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              )}
            </div>

            {normalizedSearchQuery && (
              <div className="mt-2 max-h-80 overflow-y-auto rounded-2xl border border-beige-border bg-card-white p-2 shadow-xl">
                {searchMatches.length > 0 ? (
                  searchMatches.map((product) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.slug}`}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-dark-green transition hover:bg-natural-beige"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">
                          {product.name}
                        </span>
                        <span className="block truncate text-xs text-dark-green/60">
                          {product.category
                            ? formatCategoryName(product.category.name)
                            : "Dr. Milletz"}
                        </span>
                      </span>
                      {product.variants[0] && (
                        <span className="shrink-0 text-sm font-bold text-muted-gold-dark">
                          ₹{product.variants[0].discounted_price_inr.toFixed(0)}
                        </span>
                      )}
                    </Link>
                  ))
                ) : (
                  <p className="px-3 py-4 text-center text-sm text-dark-green/70">
                    No matching products found.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {mobileOpen && (
        <div className="border-t border-muted-gold/25 bg-dark-forest px-4 py-4 xl:hidden">
          <nav className="flex flex-col space-y-2 text-sm">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 font-medium hover:bg-white/10"
            >
              Home
            </Link>
            <div ref={mobileCategoriesRef}>
              <button
                type="button"
                onClick={() => setCategoriesOpen((open) => !open)}
                aria-expanded={categoriesOpen}
                aria-controls="mobile-categories-menu"
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left font-medium hover:bg-white/10"
              >
                Categories
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 transition-transform ${categoriesOpen ? "rotate-180" : ""}`}
                />
              </button>
              {categoriesOpen && (
                <div
                  id="mobile-categories-menu"
                  className="ml-3 mt-1 flex max-h-60 flex-col gap-1 overflow-y-auto border-l border-muted-gold/30 pl-3"
                >
                  <Link
                    href="/#category-slider-heading"
                    onClick={() => {
                      setMobileOpen(false);
                      setCategoriesOpen(false);
                    }}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-gold hover:bg-white/10"
                  >
                    Browse Categories
                  </Link>
                  {categories.map((category) => (
                    <Link
                      key={category.id}
                      href={`/categories/${category.slug}`}
                      onClick={() => {
                        setMobileOpen(false);
                        setCategoriesOpen(false);
                      }}
                      className="rounded-lg px-3 py-2 text-sm text-warm-ivory/90 hover:bg-white/10 hover:text-muted-gold"
                    >
                      {formatCategoryName(category.name)}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link
              href="/track-order"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 font-medium hover:bg-white/10"
            >
              Track Order
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 font-medium hover:bg-white/10"
            >
              About Us
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 font-medium hover:bg-white/10"
            >
              Contact Us
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
};
