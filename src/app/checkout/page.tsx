import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { getCategories, getSiteSettings } from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Guest Checkout",
  description:
    "Fast guest checkout with optional GPS address autofill for Dr. Milletz orders.",
};

export default async function CheckoutPage() {
  const [{ settings }, { categories }] = await Promise.all([
    getSiteSettings(),
    getCategories(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar
        text={settings.announcement_text}
        active={settings.announcement_active}
      />
      <SiteHeader categories={categories} />
      <main className="flex-1 bg-warm-ivory">
        <CheckoutClient />
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
