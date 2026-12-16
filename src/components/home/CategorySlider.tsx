"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { formatCategoryName } from "@/lib/format-category-name";
import type { Category } from "@/types/ecommerce";

const FALLBACK_CATEGORIES: Category[] = [
  {
    id: "health-mix",
    name: "Health Mix",
    slug: "health-mix",
    description: null,
    image_url: null,
    sort_order: 0,
    is_active: true,
  },
  {
    id: "millet-products",
    name: "Millet Products",
    slug: "millet-products",
    description: null,
    image_url: null,
    sort_order: 1,
    is_active: true,
  },
  {
    id: "malt-products",
    name: "Malt Products",
    slug: "malt-products",
    description: null,
    image_url: null,
    sort_order: 2,
    is_active: true,
  },
  {
    id: "traditional-food-products",
    name: "Traditional Food Products",
    slug: "traditional-food-products",
    description: null,
    image_url: null,
    sort_order: 3,
    is_active: true,
  },
  {
    id: "masala-products",
    name: "Masala Products",
    slug: "masala-products",
    description: null,
    image_url: null,
    sort_order: 4,
    is_active: true,
  },
];

const FALLBACK_IMAGES = [
  "/images/home-carousel/shero-health-mix.jpeg",
  "/images/home-carousel/millets-grains.jpeg",
  "/images/home-carousel/family-loved.jpeg",
  "/images/home-carousel/family-cooking.jpeg",
];

const CATEGORY_IMAGES: Record<string, string> = {
  "health-mix": FALLBACK_IMAGES[0],
  "millet-products": FALLBACK_IMAGES[1],
  "malt-products": FALLBACK_IMAGES[2],
  "traditional-food-products": FALLBACK_IMAGES[3],
  "masala-products": FALLBACK_IMAGES[1],
};

interface CategorySliderProps {
  categories: Category[];
}

export function CategorySlider({ categories }: CategorySliderProps) {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const visibleCategories =
    categories.length > 0 ? categories : FALLBACK_CATEGORIES;

  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider) return;

    const updateScrollButtons = () => {
      setCanScrollLeft(slider.scrollLeft > 1);
      setCanScrollRight(
        slider.scrollLeft + slider.clientWidth < slider.scrollWidth - 1
      );
    };

    updateScrollButtons();
    const observer = new ResizeObserver(updateScrollButtons);
    observer.observe(slider);
    slider.addEventListener("scroll", updateScrollButtons, { passive: true });

    return () => {
      observer.disconnect();
      slider.removeEventListener("scroll", updateScrollButtons);
    };
  }, [visibleCategories.length]);

  function scrollSlider(direction: -1 | 1) {
    const slider = sliderRef.current;
    if (!slider) return;
    slider.scrollBy({
      left: direction * slider.clientWidth * 0.75,
      behavior: "smooth",
    });
  }

  return (
    <section
      aria-labelledby="category-slider-heading"
      className="border-b border-beige-border/70 bg-[linear-gradient(180deg,#fffdf8_0%,#f6f0e3_100%)] py-9 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
              Find Your Favorites
            </p>
            <h2
              id="category-slider-heading"
              className="mt-1 font-serif text-2xl font-bold text-dark-green sm:text-3xl"
            >
              Shop by Category
            </h2>
          </div>
          {(canScrollLeft || canScrollRight) && (
            <div className="hidden gap-2 sm:flex">
              <button
                type="button"
                aria-label="Scroll categories left"
                onClick={() => scrollSlider(-1)}
                disabled={!canScrollLeft}
                className="rounded-full border border-beige-border bg-warm-ivory p-2.5 text-dark-green transition-colors hover:border-muted-gold hover:bg-natural-beige disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Scroll categories right"
                onClick={() => scrollSlider(1)}
                disabled={!canScrollRight}
                className="rounded-full border border-beige-border bg-warm-ivory p-2.5 text-dark-green transition-colors hover:border-muted-gold hover:bg-natural-beige disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        <div
          ref={sliderRef}
          aria-label="Product categories"
          className="flex touch-pan-x snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-6"
        >
          <Link
            href="/#category-slider-heading"
            className="group flex w-[104px] shrink-0 snap-start flex-col items-center text-center sm:w-32 md:w-36"
          >
            <span className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-full border border-muted-gold/50 bg-[linear-gradient(135deg,#fffdf8,#eadbbd)] shadow-[0_10px_28px_rgba(146,113,58,0.14)] transition duration-300 group-hover:-translate-y-1 group-hover:border-muted-gold group-hover:shadow-[0_16px_34px_rgba(146,113,58,0.22)]">
              <ShoppingBag
                aria-hidden="true"
                className="h-10 w-10 text-deep-green sm:h-12 sm:w-12"
              />
            </span>
            <span className="mt-3 text-xs font-semibold leading-snug text-dark-green transition-colors group-hover:text-muted-gold-dark sm:mt-4 sm:text-sm">
              Browse Categories
            </span>
          </Link>
          {visibleCategories.map((category, index) => {
            const image =
              category.image_url ||
              CATEGORY_IMAGES[category.slug] ||
              FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];

            return (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="group flex w-[104px] shrink-0 snap-start flex-col items-center text-center sm:w-32 md:w-36"
              >
                <span className="relative block aspect-square w-full overflow-hidden rounded-full border border-muted-gold/45 bg-warm-ivory shadow-[0_10px_28px_rgba(9,31,23,0.10)] ring-2 ring-white/70 transition duration-300 group-hover:-translate-y-1 group-hover:border-muted-gold group-hover:shadow-[0_16px_34px_rgba(9,31,23,0.18)]">
                  <Image
                    src={image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 104px, 144px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </span>
                <span className="mt-3 text-xs font-semibold leading-snug text-dark-green transition-colors group-hover:text-muted-gold-dark sm:mt-4 sm:text-sm">
                  {formatCategoryName(category.name)}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
