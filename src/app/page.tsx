import Link from "next/link";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { CategorySlider } from "@/components/home/CategorySlider";
import { ProductCard } from "@/components/shop/ProductCard";
import {
  getBanners,
  getCategories,
  getProducts,
  getSiteSettings,
} from "@/lib/db/catalog";

export const instant = false;

export default async function HomePage() {
  const [
    { settings },
    { categories },
    banners,
    { products },
  ] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getBanners("hero"),
    getProducts({ all: true }),
  ]);

  const categoryProductGroups = categories
    .map((category) => ({
      category,
      products: products.filter(
        (product) => product.category_id === category.id
      ),
    }))
    .filter(({ products: categoryProducts }) => categoryProducts.length > 0);

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.brand_name,
    description: settings.tagline,
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://drmilletz.com",
    logo: "/images/dr-milletz-logo.jpg",
    contactPoint: {
      "@type": "ContactPoint",
      telephone: settings.contact_phone,
      email: settings.contact_email,
      contactType: "customer service",
    },
  };

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <AnnouncementBar
        text={settings.announcement_text}
        active={settings.announcement_active}
      />
      <SiteHeader categories={categories} />
      <main className="flex-1">
        <HeroCarousel banners={banners} />
        <CategorySlider categories={categories} />
        {categoryProductGroups.map(
          ({ category, products: categoryProducts }) => (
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
                  <Link
                    href={`/shop?category=${encodeURIComponent(category.slug)}`}
                    className="shrink-0 text-sm font-semibold text-deep-green underline underline-offset-4 hover:text-dark-green"
                  >
                    View all {category.name}
                  </Link>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                  {categoryProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            </section>
          )
        )}
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
