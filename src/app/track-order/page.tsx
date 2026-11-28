import { Suspense } from "react";
import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { TrackOrderClient } from "@/components/orders/TrackOrderClient";
import { getCategories, getSiteSettings } from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Track Your Order",
  description:
    "Check live order processing, packing, and shipping updates with your Order ID and mobile number.",
};

async function TrackContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParamsPromise;
  const orderNumber =
    typeof sp.orderNumber === "string" ? sp.orderNumber : "";
  const [{ settings }, { categories }] = await Promise.all([
    getSiteSettings(),
    getCategories(),
  ]);

  return (
    <>
      <AnnouncementBar
        text={settings.announcement_text}
        active={settings.announcement_active}
      />
      <SiteHeader categories={categories} />
      <main className="flex-1 bg-warm-ivory">
        <TrackOrderClient initialOrderNumber={orderNumber} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}

export default function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center py-20 text-sm">
            Loading order tracker...
          </div>
        }
      >
        <TrackContent searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
