import { Sprout } from "lucide-react";

interface ProductSlot {
  id: string;
  slotLabel: string;
  title: string;
  subtitle: string;
  priceDisplay: string;
  highlightNote: string;
}

const PRODUCT_SLOTS: readonly ProductSlot[] = [
  {
    id: "slot-1",
    slotLabel: "Template Slot 01",
    title: "Product Title Placeholder",
    subtitle: "Product name, pack weight, and description will be added here.",
    priceDisplay: "₹ 0.00",
    highlightNote: "Muted Gold Price Highlight",
  },
  {
    id: "slot-2",
    slotLabel: "Template Slot 02",
    title: "Product Title Placeholder",
    subtitle: "Product name, pack weight, and description will be added here.",
    priceDisplay: "₹ 0.00",
    highlightNote: "Muted Gold Price Highlight",
  },
  {
    id: "slot-3",
    slotLabel: "Template Slot 03",
    title: "Product Title Placeholder",
    subtitle: "Product name, pack weight, and description will be added here.",
    priceDisplay: "₹ 0.00",
    highlightNote: "Muted Gold Price Highlight",
  },
] as const;

/**
 * Product card template preview styled in White (#FFFFFF) and Natural Beige (#F2E9D8)
 * with Muted Gold (#B89242) price highlights.
 */
export function ProductTemplateSection() {
  return (
    <section
      id="products"
      className="border-b border-beige-border bg-natural-beige/45 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
              Card Style Preview
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
              Product Card Templates
            </h2>
          </div>
          <p className="max-w-md text-sm text-dark-green/75">
            White card surfaces paired with Natural Beige frames and Muted Gold
            price highlights, ready for catalog items.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PRODUCT_SLOTS.map((slot) => (
            <article
              key={slot.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-beige-border bg-card-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 border-b border-beige-border bg-natural-beige px-6 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-muted-gold/40 bg-card-white text-deep-green">
                  <Sprout className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-dark-green/70">
                  {slot.slotLabel}
                </span>
                <span className="text-xs text-dark-green/55">
                  Natural Beige Media Frame (#F2E9D8)
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-dark-green">
                    {slot.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-dark-green/70">
                    {slot.subtitle}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-natural-beige pt-4">
                  <div className="inline-flex items-baseline gap-2 rounded-lg border border-muted-gold/50 bg-muted-gold-soft px-3 py-1.5">
                    <span className="text-lg font-bold tracking-tight text-muted-gold-dark">
                      {slot.priceDisplay}
                    </span>
                    <span className="text-[11px] font-medium text-muted-gold-dark/85">
                      {slot.highlightNote}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
