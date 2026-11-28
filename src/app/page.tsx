import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { HomeCatalogSections } from "@/components/home/HomeCatalogSections";
import { NewsletterSection } from "@/components/home/NewsletterSection";
import {
  getBanners,
  getCategories,
  getCombos,
  getFeaturedTestimonials,
  getProducts,
  getSiteSettings,
} from "@/lib/db/catalog";

export const instant = false;

export default async function HomePage() {
  const [
    { settings, dbConnected },
    { categories },
    heroBanners,
    promoBanners,
    bestSellersRes,
    newArrivalsRes,
    healthMixRes,
    combosRes,
    testimonials,
  ] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getBanners("hero"),
    getBanners("promo"),
    getProducts({ bestSeller: true, limit: 4 }),
    getProducts({ newArrival: true, limit: 4 }),
    getProducts({ healthMix: true, limit: 4 }),
    getCombos(),
    getFeaturedTestimonials(),
  ]);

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
        <HeroCarousel banners={heroBanners} />
        <HomeCatalogSections
          dbConnected={dbConnected}
          settings={settings}
          categories={categories}
          bestSellers={bestSellersRes.products}
          newArrivals={newArrivalsRes.products}
          healthMixes={healthMixRes.products}
          combos={combosRes.combos}
          promoBanners={promoBanners}
          testimonials={testimonials}
        />
        <NewsletterSection />
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
