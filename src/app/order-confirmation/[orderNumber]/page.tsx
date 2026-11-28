import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, PackageSearch } from "lucide-react";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getCategories, getSiteSettings } from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Order Confirmed",
};

async function ConfirmationContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await paramsPromise;
  const decodedOrderNumber = decodeURIComponent(orderNumber);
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
      <main className="flex flex-1 items-center justify-center bg-warm-ivory px-4 py-16">
        <div className="w-full max-w-xl rounded-3xl border border-beige-border bg-card-white p-8 text-center shadow-sm sm:p-10">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-natural-beige text-deep-green">
            <CheckCircle2 className="h-9 w-9" />
          </span>

          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
            Thank You For Your Order
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-dark-green">
            Order Placed Successfully
          </h1>

          <div className="mt-6 rounded-2xl border border-muted-gold/50 bg-muted-gold-soft px-6 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-dark-green/70">
              Your Order ID
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-dark-green">
              {decodedOrderNumber}
            </p>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-dark-green/80">
            Save your Order ID along with your registered mobile number to check
            packing and dispatch status anytime.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/track-order?orderNumber=${encodeURIComponent(
                decodedOrderNumber
              )}`}
              className="inline-flex items-center gap-2 rounded-full bg-deep-green px-6 py-3 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover"
            >
              <PackageSearch className="h-4 w-4" />
              <span>Track Order</span>
            </Link>
            <Link
              href="/shop"
              className="rounded-full border border-beige-border bg-warm-ivory px-6 py-3 text-sm font-semibold text-dark-green hover:bg-natural-beige"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}

export default function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center py-20 text-sm">
            Loading confirmation...
          </div>
        }
      >
        <ConfirmationContent paramsPromise={params} />
      </Suspense>
    </div>
  );
}
