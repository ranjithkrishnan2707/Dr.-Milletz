"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { Banner } from "@/types/ecommerce";

interface HeroCarouselProps {
  banners: Banner[];
}

const FALLBACK_HERO: Banner = {
  id: "default-hero",
  title: "Gift From Mother Nature",
  subtitle:
    "Pure homemade Paruthi Paal Mix, millet nutrition, traditional malts, and aromatic masalas — crafted with zero preservatives and no white sugar.",
  badge_text: "Dr. Milletz™ • Pure Homemade Craft",
  cta_label: "Shop Now",
  cta_href: "/shop",
  image_url: "/images/products/paruthi-paal-mix-200g.jpg",
  placement: "hero",
  sort_order: 1,
  is_active: true,
};

export function HeroCarousel({ banners }: HeroCarouselProps) {
  const slides = banners.length > 0 ? banners : [FALLBACK_HERO];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const active = slides[index % slides.length];

  return (
    <section className="relative overflow-hidden border-b border-beige-border bg-warm-ivory">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 md:py-16 lg:px-8">
        <div className="md:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
            >
              <div className="mb-5">
                <BrandLogo variant="compact" priority />
              </div>

              {active.badge_text && (
                <span className="inline-flex items-center rounded-full border border-muted-gold/50 bg-muted-gold-soft px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted-gold-dark">
                  {active.badge_text}
                </span>
              )}

              <h1 className="mt-4 font-serif text-4xl font-bold leading-tight tracking-tight text-dark-green sm:text-5xl lg:text-6xl">
                {active.title}
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-dark-green/80 sm:text-lg">
                {active.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href={active.cta_href || "/shop"}
                  className="inline-flex items-center gap-2.5 rounded-full bg-deep-green px-8 py-3.5 text-sm font-semibold text-warm-ivory shadow-sm transition-colors hover:bg-deep-green-hover sm:text-base"
                >
                  <span>{active.cta_label || "Shop Now"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/combos"
                  className="inline-flex items-center rounded-full border border-beige-border bg-card-white px-6 py-3.5 text-sm font-semibold text-dark-green transition-colors hover:bg-natural-beige/70 sm:text-base"
                >
                  Combo Offers
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>

          {slides.length > 1 && (
            <div className="mt-8 flex items-center gap-3">
              <button
                type="button"
                aria-label="Previous banner"
                onClick={() =>
                  setIndex((prev) => (prev - 1 + slides.length) % slides.length)
                }
                className="rounded-full border border-beige-border bg-card-white p-2 text-dark-green hover:bg-natural-beige"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex gap-2">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setIndex(i)}
                    className={`h-2.5 rounded-full transition-all ${
                      i === index
                        ? "w-7 bg-deep-green"
                        : "w-2.5 bg-beige-border hover:bg-muted-gold"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Next banner"
                onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
                className="rounded-full border border-beige-border bg-card-white p-2 text-dark-green hover:bg-natural-beige"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div className="md:col-span-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id + "-img"}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.4 }}
              className="relative mx-auto aspect-[3/4] max-w-sm overflow-hidden rounded-3xl border border-beige-border bg-natural-beige shadow-lg"
            >
              <Image
                src={
                  active.image_url || "/images/products/paruthi-paal-mix-200g.jpg"
                }
                alt={active.title}
                fill
                priority
                sizes="(max-width: 768px) 90vw, 400px"
                className="object-cover"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
