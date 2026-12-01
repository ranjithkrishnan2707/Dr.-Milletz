"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useCart } from "@/components/providers/CartProvider";
import type { Category } from "@/types/ecommerce";

interface SiteHeaderProps {
  categories?: Category[];
}

const DEFAULT_CATEGORIES = [
  { name: "Health Mix", slug: "health-mix" },
  { name: "Millet Products", slug: "millet-products" },
  { name: "Malt Products", slug: "malt-products" },
  { name: "Traditional Food Products", slug: "traditional-food-products" },
  { name: "Masala Products", slug: "masala-products" },
];

export function SiteHeader({ categories }: SiteHeaderProps) {
  const router = useRouter();
  const { itemCount, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);

  const navCategories =
    categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
        setCategoryMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-muted-gold/30 bg-deep-forest text-warm-ivory shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex rounded-lg p-2 text-warm-ivory hover:bg-white/10 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link
            href="/"
            aria-label="Dr. Milletz Home"
            className="inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-muted-gold"
          >
            <BrandLogo variant="compact" priority />
          </Link>
        </div>

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-5 lg:flex"
        >
          <Link
            href="/"
            className="text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
          >
            Home
          </Link>
          <Link
            href="/shop"
            className="text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
          >
            Shop All
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setCategoryMenuOpen((v) => !v)}
              aria-expanded={categoryMenuOpen}
              aria-controls="desktop-category-menu"
              className="inline-flex items-center gap-1 text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
            >
              <span>Categories</span>
              <ChevronDown className="h-4 w-4" />
            </button>

            {categoryMenuOpen && (
              <div
                id="desktop-category-menu"
                className="absolute left-0 top-full z-50 w-64 pt-2"
              >
                <div className="rounded-xl border border-beige-border bg-card-white p-2 text-dark-green shadow-xl">
                  {navCategories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                      onClick={() => setCategoryMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-natural-beige"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/combos"
            className="text-sm font-medium text-warm-ivory/90 transition-colors hover:text-muted-gold"
          >
            Combo Offers
          </Link>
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
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search products"
            className="inline-flex items-center gap-1.5 rounded-full border border-warm-ivory/20 px-3 py-1.5 text-xs font-medium text-warm-ivory transition-colors hover:border-muted-gold hover:text-muted-gold"
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open shopping cart"
            className="relative inline-flex items-center gap-2 rounded-full bg-deep-green px-3.5 py-2 text-xs font-semibold text-warm-ivory ring-1 ring-muted-gold/40 transition-colors hover:bg-deep-green-hover"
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
        <div className="border-t border-muted-gold/25 bg-dark-forest px-4 py-3 sm:px-6">
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto flex max-w-2xl items-center gap-2"
          >
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Paruthi Paal Mix, Millet, Malt, Masala..."
              className="flex-1 rounded-full border border-muted-gold/40 bg-warm-ivory px-4 py-2 text-sm text-dark-green placeholder:text-dark-green/50 focus:outline-none focus:ring-2 focus:ring-muted-gold"
            />
            <button
              type="submit"
              className="rounded-full bg-deep-green px-5 py-2 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover"
            >
              Find
            </button>
          </form>
        </div>
      )}

      {mobileOpen && (
        <div className="border-t border-muted-gold/25 bg-dark-forest px-4 py-4 lg:hidden">
          <nav className="flex flex-col space-y-2 text-sm">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 font-medium hover:bg-white/10"
            >
              Home
            </Link>
            <Link
              href="/shop"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 font-medium hover:bg-white/10"
            >
              Shop All
            </Link>
            {navCategories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-5 py-1.5 text-warm-ivory/80 hover:bg-white/10"
              >
                {cat.name}
              </Link>
            ))}
            <Link
              href="/combos"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 font-medium hover:bg-white/10"
            >
              Combo Offers
            </Link>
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
}
