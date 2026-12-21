import type { Metadata } from "next";
import Image from "next/image";
import { InfoPageShell } from "@/components/layout/InfoPageShell";
import { getSiteSettings } from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Dr. Milletz — Gift From Mother Nature, our homemade small-batch craft, and clean ingredients.",
};

export default async function AboutPage() {
  const { settings } = await getSiteSettings();

  return (
    <InfoPageShell
      eyebrow="Our Story"
      title={`About ${settings.brand_name}`}
      subtitle={settings.tagline}
      settings={settings}
    >
      <div className="grid items-center gap-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-beige-border bg-natural-beige">
            <Image
              src={
                settings.about_brand?.image_url ||
                "/images/products/paruthi-paal-mix-200g.jpg"
              }
              alt="Dr. Milletz homemade millet products"
              fill
              sizes="(max-width: 768px) 90vw, 350px"
              className="object-cover"
            />
          </div>
        </div>
        <div className="space-y-4 md:col-span-7">
          <h2 className="font-serif text-2xl font-bold text-dark-green">
            {settings.about_brand?.headline ?? "Gift From Mother Nature"}
          </h2>
          <p>{settings.about_brand?.story}</p>
          <p className="font-semibold text-deep-green">
            {settings.about_brand?.promise}
          </p>
        </div>
      </div>

      <div className="border-t border-beige-border pt-6">
        <h2 className="font-serif text-xl font-bold text-dark-green">
          Our Quality Standards
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {settings.why_choose_us.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-beige-border bg-warm-ivory/60 p-4"
            >
              <h3 className="font-serif text-base font-bold text-dark-green">
                {item.title}
              </h3>
              <p className="mt-1 text-xs text-dark-green/75">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </InfoPageShell>
  );
}
