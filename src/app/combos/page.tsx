import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ComboCard } from "@/components/shop/ComboCard";
import {
  getCategories,
  getCombos,
  getSiteSettings,
} from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Special Combo Offers",
  description:
    "Value bundles combining Dr. Milletz health mixes, millet foods, and traditional blends.",
};

export default async function CombosPage() {
  const [{ settings }, { categories }, { combos, dbConnected }] =
    await Promise.all([
      getSiteSettings(),
      getCategories(),
      getCombos(),
    ]);

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar
        text={settings.announcement_text}
        active={settings.announcement_active}
      />
      <SiteHeader categories={categories} />
      <main className="flex-1 bg-warm-ivory py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 border-b border-beige-border pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
              Curated Value Packs
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-dark-green sm:text-4xl">
              Special Combo Offers
            </h1>
            <p className="mt-2 text-sm text-dark-green/75">
              Save more with bundled homemade mixes — inventory is verified
              across every included product.
            </p>
          </div>

          {!dbConnected && (
            <div className="mb-6 rounded-2xl border border-muted-gold/50 bg-muted-gold-soft p-4 text-sm text-dark-green">
              Connect MongoDB to manage and display live combo
              offers.
            </div>
          )}

          {combos.length === 0 ? (
            <div className="rounded-2xl border border-beige-border bg-card-white p-10 text-center text-sm text-dark-green/75">
              No active combo offers published yet. Create combo offers from the
              Admin Dashboard.
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {combos.map((combo) => (
                <ComboCard key={combo.id} combo={combo} />
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
