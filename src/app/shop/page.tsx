import { Suspense } from "react";
import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";
import {
  getCategories,
  getProducts,
  getSiteSettings,
} from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Shop All Products",
  description:
    "Browse Dr. Milletz homemade health mixes, millet products, malts, traditional foods, and masalas.",
};

async function ShopContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParamsPromise;
  const category = typeof sp.category === "string" ? sp.category : "all";
  const search = typeof sp.search === "string" ? sp.search : "";
  const bestSeller = sp.bestSeller === "true";
  const newArrival = sp.newArrival === "true";
  const healthMix = sp.healthMix === "true";
  const sort =
    typeof sp.sort === "string" ? sp.sort : "newest";

  const [{ settings }, { categories }, { products, total, dbConnected }] =
    await Promise.all([
      getSiteSettings(),
      getCategories(),
      getProducts({
        categorySlug: category,
        search,
        bestSeller,
        newArrival,
        healthMix,
        all: category === "all",
        sort:
          sort === "price_asc" ||
          sort === "price_desc" ||
          sort === "popularity"
            ? sort
            : "newest",
        page: 1,
        limit: 12,
      }),
    ]);

  return (
    <>
      <AnnouncementBar
        text={settings.announcement_text}
        active={settings.announcement_active}
      />
      <SiteHeader categories={categories} />
      <main className="flex-1 bg-warm-ivory">
        <ShopCatalogClient
          initialProducts={products}
          initialTotal={total}
          categories={categories}
          dbConnected={dbConnected}
          initialFilters={{
            category,
            search,
            bestSeller,
            newArrival,
            healthMix,
            sort,
          }}
        />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center py-20 text-sm text-dark-green/70">
            Loading product catalogue...
          </div>
        }
      >
        <ShopContent searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
