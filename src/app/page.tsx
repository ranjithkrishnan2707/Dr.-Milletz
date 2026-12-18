import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { CategorySlider } from "@/components/home/CategorySlider";
import { HomeProductSearch } from "@/components/home/HomeProductSearch";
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

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.brand_name,
    description: settings.tagline,
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://drmilletz.com",
    logo: "/images/dr-milletz-logo.png",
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
      <SiteHeader categories={categories} products={products} />
      <main className="flex-1">
        <HeroCarousel banners={banners} />
        <AnnouncementBar
          text={settings.announcement_text}
          active={settings.announcement_active}
          ticker
        />
        <CategorySlider categories={categories} />
        <HomeProductSearch categories={categories} products={products} />
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
