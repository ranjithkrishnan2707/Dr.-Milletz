"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Award,
  CheckCircle2,
  Database,
  Share2,
  Leaf,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import { QuickViewModal } from "@/components/shop/QuickViewModal";
import { ComboCard } from "@/components/shop/ComboCard";
import type {
  Banner,
  Category,
  Combo,
  Product,
  Review,
  SiteSettings,
} from "@/types/ecommerce";

interface HomeCatalogSectionsProps {
  dbConnected: boolean;
  settings: SiteSettings;
  categories: Category[];
  bestSellers: Product[];
  newArrivals: Product[];
  healthMixes: Product[];
  combos: Combo[];
  promoBanners: Banner[];
  testimonials: Review[];
}

export function HomeCatalogSections({
  dbConnected,
  settings,
  categories,
  bestSellers,
  newArrivals,
  healthMixes,
  combos,
  promoBanners,
  testimonials,
}: HomeCatalogSectionsProps) {
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );

  const avgReviewScore =
    testimonials.length > 0
      ? (
          testimonials.reduce((acc, r) => acc + r.rating, 0) /
          testimonials.length
        ).toFixed(1)
      : "5.0";

  return (
    <>
      {!dbConnected && (
        <section className="border-b border-muted-gold/40 bg-muted-gold-soft px-4 py-4">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Database className="mt-0.5 h-5 w-5 shrink-0 text-muted-gold-dark" />
              <div className="text-xs text-dark-green sm:text-sm">
                <span className="font-bold">MongoDB not connected yet:</span>{" "}
                Add <code className="font-mono">MONGODB_URI</code> to{" "}
                <code className="font-mono">.env.local</code> to load live products (including{" "}
                <strong>Dr. Milletz – Paruthi Paal Mix – 200g</strong>).
              </div>
            </div>
            <Link
              href="/admin"
              className="shrink-0 rounded-full bg-deep-green px-4 py-1.5 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover"
            >
              Open Admin Setup
            </Link>
          </div>
        </section>
      )}

      {/* 7. Featured Categories */}
      <section className="border-b border-beige-border bg-card-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                Wholesome Collections
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-sm font-semibold text-deep-green underline underline-offset-4 hover:text-dark-green"
            >
              Shop All →
            </Link>
          </div>

          {categories.length === 0 ? (
            <p className="rounded-2xl border border-beige-border bg-warm-ivory p-6 text-sm text-dark-green/75">
              Categories load directly from your PostgreSQL database once
              migrations are applied.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                  className="group flex flex-col justify-between rounded-2xl border border-beige-border bg-warm-ivory/70 p-5 transition-all hover:-translate-y-0.5 hover:border-muted-gold hover:bg-natural-beige/70"
                >
                  <div>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-deep-forest text-muted-gold">
                      <Leaf className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-serif text-lg font-bold text-dark-green group-hover:text-deep-green">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-dark-green/70">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <span className="mt-4 text-xs font-semibold text-muted-gold-dark">
                    Explore →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 8. Best-Selling Products */}
      <section className="border-b border-beige-border bg-warm-ivory py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                Customer Favorites
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
                Best-Selling Products
              </h2>
            </div>
            <Link
              href="/shop?bestSeller=true"
              className="text-sm font-semibold text-deep-green underline underline-offset-4"
            >
              View All →
            </Link>
          </div>

          {bestSellers.length === 0 ? (
            <EmptyProductNotice label="best-selling products" />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. New Arrivals */}
      <section className="border-b border-beige-border bg-card-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                Freshly Crafted
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
                New Arrivals
              </h2>
            </div>
            <Link
              href="/shop?newArrival=true"
              className="text-sm font-semibold text-deep-green underline underline-offset-4"
            >
              View All →
            </Link>
          </div>

          {newArrivals.length === 0 ? (
            <EmptyProductNotice label="new arrivals" />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 10. Featured Health Mix Products */}
      <section className="border-b border-beige-border bg-natural-beige/45 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                Daily Nourishment
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
                Featured Health Mix Products
              </h2>
            </div>
            <Link
              href="/shop?healthMix=true"
              className="text-sm font-semibold text-deep-green underline underline-offset-4"
            >
              Explore Health Mixes →
            </Link>
          </div>

          {healthMixes.length === 0 ? (
            <EmptyProductNotice label="featured health mixes" />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {healthMixes.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 11. Special Combo Offers */}
      <section className="border-b border-beige-border bg-card-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                Curated Bundles
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
                Special Combo Offers
              </h2>
            </div>
            <Link
              href="/combos"
              className="text-sm font-semibold text-deep-green underline underline-offset-4"
            >
              View All Combos →
            </Link>
          </div>

          {combos.length === 0 ? (
            <div className="rounded-2xl border border-beige-border bg-warm-ivory p-6 text-sm text-dark-green/75">
              Combo bundles created in the Admin Dashboard will appear here with
              combined savings and automatic multi-item stock validation.
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {combos.slice(0, 3).map((combo) => (
                <ComboCard key={combo.id} combo={combo} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 12. Promotional Banners */}
      <section className="border-b border-beige-border bg-deep-forest py-12 text-warm-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            {(promoBanners.length > 0
              ? promoBanners
              : [
                  {
                    id: "promo-default-1",
                    title: `Free Shipping Above ₹${settings.free_shipping_threshold_inr}`,
                    subtitle:
                      "Delivered fresh across India in food-grade resealable pouches.",
                    badge_text: "Pan-India Delivery",
                    cta_label: "Shop Now",
                    cta_href: "/shop",
                    image_url: "/images/products/paruthi-paal-mix-200g.jpg",
                    placement: "promo" as const,
                    sort_order: 1,
                    is_active: true,
                  },
                  {
                    id: "promo-default-2",
                    title: "Use Code MILLETZ10",
                    subtitle:
                      "Save 10% on orders above ₹399 — apply directly in checkout.",
                    badge_text: "Special Offer",
                    cta_label: "Browse Combos",
                    cta_href: "/combos",
                    image_url: "/images/products/paruthi-paal-mix-200g.jpg",
                    placement: "promo" as const,
                    sort_order: 2,
                    is_active: true,
                  },
                ]
            )
              .slice(0, 2)
              .map((banner) => (
                <div
                  key={banner.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-muted-gold/35 bg-dark-forest/80 p-7 sm:flex-row sm:items-center"
                >
                  <div>
                    {banner.badge_text && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted-gold/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-gold">
                        <Sparkles className="h-3 w-3" />
                        {banner.badge_text}
                      </span>
                    )}
                    <h3 className="mt-3 font-serif text-2xl font-bold">
                      {banner.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-warm-ivory/80">
                      {banner.subtitle}
                    </p>
                  </div>
                  <Link
                    href={banner.cta_href || "/shop"}
                    className="shrink-0 rounded-full bg-muted-gold px-6 py-2.5 text-center text-xs font-bold text-dark-forest transition-colors hover:bg-warm-ivory"
                  >
                    {banner.cta_label || "Shop Now"}
                  </Link>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* 13. Why Choose Us */}
      <section className="border-b border-beige-border bg-warm-ivory py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
              Our Promise
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
              Why Choose Dr. Milletz
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {settings.why_choose_us.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-beige-border bg-card-white p-6 shadow-xs"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-natural-beige text-deep-green">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-serif text-lg font-bold text-dark-green">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-dark-green/75">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 14. Ingredients & Product Quality */}
      <section className="border-b border-beige-border bg-card-white py-14">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 md:grid-cols-12 lg:px-8">
          <div className="md:col-span-5">
            <div className="relative aspect-[3/4] max-w-sm overflow-hidden rounded-3xl border border-beige-border bg-natural-beige shadow-sm">
              <Image
                src="/images/products/paruthi-paal-mix-200g.jpg"
                alt="Dr. Milletz pure ingredients and homemade craft"
                fill
                sizes="(max-width: 768px) 90vw, 400px"
                className="object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
              Clean Formulation
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
              Ingredients &amp; Quality Craftsmanship
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-dark-green/80 sm:text-base">
              Every Dr. Milletz blend is prepared using traditional culinary
              methods — carefully cleaned botanicals, slow-roasted grains, and
              zero artificial shortcuts.
            </p>

            <div className="mt-6 space-y-4">
              {settings.ingredients_quality.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3.5 rounded-2xl border border-beige-border bg-warm-ivory/60 p-4"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-deep-green" />
                  <div>
                    <h3 className="text-sm font-bold text-dark-green">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-dark-green/75 sm:text-sm">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 15 & 16. Customer Testimonials & Reviews */}
      <section className="border-b border-beige-border bg-natural-beige/40 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                Customer Reviews &amp; Ratings
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
                Loved by Families Across India
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-muted-gold/50 bg-card-white px-4 py-2 text-sm font-semibold text-dark-green">
              <Star className="h-4 w-4 text-muted-gold" fill="currentColor" />
              <span>{avgReviewScore} / 5.0</span>
              <span className="text-dark-green/60">
                ({testimonials.length} verified reviews)
              </span>
            </div>
          </div>

          {testimonials.length === 0 ? (
            <div className="rounded-2xl border border-beige-border bg-card-white p-6 text-sm text-dark-green/75">
              Customer reviews submitted on product pages appear here once
              approved in the Admin Dashboard.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {testimonials.slice(0, 6).map((review) => (
                <article
                  key={review.id}
                  className="flex flex-col justify-between rounded-2xl border border-beige-border bg-card-white p-6 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-1 text-muted-gold">
                      {Array.from({ length: review.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4" fill="currentColor" />
                      ))}
                    </div>
                    {review.title && (
                      <h3 className="mt-3 font-serif text-base font-bold text-dark-green">
                        {review.title}
                      </h3>
                    )}
                    <p className="mt-2 text-sm leading-relaxed text-dark-green/80">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </div>
                  <div className="mt-4 border-t border-natural-beige pt-3 text-xs">
                    <p className="font-bold text-dark-green">
                      {review.customer_name}
                    </p>
                    {review.product_name && (
                      <p className="text-muted-gold-dark">
                        {review.product_name}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 17. About the Brand */}
      <section className="border-b border-beige-border bg-warm-ivory py-14">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-natural-beige text-deep-green">
            <Award className="h-6 w-6" />
          </span>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
            About Dr. Milletz
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green sm:text-4xl">
            {settings.about_brand?.headline ?? "Gift From Mother Nature"}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-dark-green/80">
            {settings.about_brand?.story}
          </p>
          {settings.about_brand?.promise && (
            <p className="mt-3 text-sm font-semibold text-deep-green">
              {settings.about_brand.promise}
            </p>
          )}
          <div className="mt-7">
            <Link
              href="/about"
              className="inline-flex rounded-full border border-deep-green px-6 py-2.5 text-sm font-semibold text-deep-green transition-colors hover:bg-deep-green hover:text-warm-ivory"
            >
              Read Our Full Story
            </Link>
          </div>
        </div>
      </section>

      {/* 18. Instagram / Social Media */}
      <section className="bg-card-white py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-natural-beige text-deep-green">
              <Share2 className="h-6 w-6" />
            </span>
            <div>
              <h2 className="font-serif text-2xl font-bold text-dark-green">
                Follow Dr. Milletz Community
              </h2>
              <p className="text-sm text-dark-green/75">
                Traditional recipes, preparation tips, and new harvest updates.
              </p>
            </div>
          </div>
          <a
            href={settings.instagram_url || "https://instagram.com/drmilletz"}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-deep-green px-6 py-3 text-sm font-semibold text-warm-ivory transition-colors hover:bg-deep-green-hover"
          >
            @drmilletz on Instagram
          </a>
        </div>
      </section>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </>
  );
}

function EmptyProductNotice({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-beige-border bg-card-white p-6 text-sm text-dark-green/75">
      No {label} found in the database yet. Add or seed products via MongoDB or the{" "}
      <Link href="/admin" className="font-semibold text-deep-green underline">
        Admin Dashboard
      </Link>
      .
    </div>
  );
}
