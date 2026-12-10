"use client";

import { useState, useEffect, useRef, type FC } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  Menu,
  ShoppingBag,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useCart } from "@/components/providers/CartProvider";
import type { Category } from "@/types/ecommerce";

interface SiteHeaderProps {
  categories?: Category[];
}

export const SiteHeader: FC<SiteHeaderProps> = ({ categories = [] }) => {
  const router = useRouter();
  const { itemCount, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const desktopCategoriesRef = useRef<HTMLDivElement>(null);
  const mobileCategoriesRef = useRef<HTMLDivElement>(null);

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
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node)) return;
      if (
        desktopCategoriesRef.current?.contains(e.target) ||
        mobileCategoriesRef.current?.contains(e.target)
      ) {
        return;
      }
      setCategoriesOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-muted-gold/30 bg-deep-forest text-warm-ivory shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex rounded-lg p-2 text-warm-ivory hover:bg-white/10 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back to previous page"
            title="Back"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-warm-ivory/20 text-warm-ivory transition-colors hover:border-muted-gold hover:text-muted-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-muted-gold"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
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
                    href={`/#category-${category.slug}-heading`}
                    onClick={() => setCategoriesOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-warm-ivory/90 hover:bg-white/10 hover:text-muted-gold"
                  >
                    {category.name}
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
                      href={`/#category-${category.slug}-heading`}
                      onClick={() => {
                        setMobileOpen(false);
                        setCategoriesOpen(false);
                      }}
                      className="rounded-lg px-3 py-2 text-sm text-warm-ivory/90 hover:bg-white/10 hover:text-muted-gold"
                    >
                      {category.name}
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
