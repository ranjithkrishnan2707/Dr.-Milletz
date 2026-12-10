import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { getCategories, getSiteSettings } from "@/lib/db/catalog";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";

export const instant = false;

export const metadata: Metadata = {
  title: "Guest Checkout",
  description:
    "Fast guest checkout with Razorpay online payments, Cash on Delivery, and optional GPS address autofill for Dr. Milletz orders.",
};

async function CheckoutContent() {
  await connection();
  const razorpayEnabled = isRazorpayConfigured();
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
        <CheckoutClient
          razorpayEnabled={razorpayEnabled}
          brandName={settings.brand_name}
        />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center bg-warm-ivory py-20 text-sm text-dark-green/70">
            Loading checkout...
          </div>
        }
      >
        <CheckoutContent />
      </Suspense>
    </div>
  );
}
