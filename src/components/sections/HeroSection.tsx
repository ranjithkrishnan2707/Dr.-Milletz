import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

/**
 * Hero section styled on Warm Ivory (#FAF6EE) with Dark Green (#143324) heading
 * and Deep Green (#1E4D36) Shop Now button with Ivory text.
 */
export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-beige-border bg-warm-ivory">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-deep-forest via-muted-gold to-deep-forest opacity-60"
      />

      <div className="mx-auto flex max-w-5xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
        <div className="mb-8">
          <BrandLogo variant="hero" priority />
        </div>

        <p className="mb-3 inline-flex items-center rounded-full border border-muted-gold/45 bg-muted-gold-soft px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
          Brand &amp; Color Template
        </p>

        <h1 className="font-serif text-4xl font-bold tracking-tight text-dark-green sm:text-5xl md:text-6xl">
          Dr. Milletz
        </h1>

        <p className="mt-3 text-lg font-medium text-dark-green/85 sm:text-xl">
          Gift From Mother Nature
        </p>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-dark-green/70 sm:text-base">
          Storefront foundation configured with our official logo and color
          palette. Product catalog and additional sections will be added step by
          step.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="#products"
            className="inline-flex items-center gap-2.5 rounded-full bg-deep-green px-8 py-3.5 text-sm font-semibold tracking-wide text-warm-ivory shadow-sm transition-all hover:bg-deep-green-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-muted-gold focus-visible:ring-offset-2 focus-visible:ring-offset-warm-ivory sm:text-base"
          >
            <span>Shop Now</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            href="#palette"
            className="inline-flex items-center rounded-full border border-beige-border bg-card-white px-6 py-3.5 text-sm font-semibold text-dark-green transition-colors hover:border-muted-gold/60 hover:bg-natural-beige/60 sm:text-base"
          >
            View Color Template
          </Link>
        </div>
      </div>
    </section>
  );
}
