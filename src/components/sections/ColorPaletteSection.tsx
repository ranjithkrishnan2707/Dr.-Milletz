import { BRAND_COLORS } from "@/lib/theme/colors";

/**
 * Visual color template reference showing every defined Dr. Milletz brand token.
 */
export function ColorPaletteSection() {
  return (
    <section id="palette" className="bg-card-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
            Design System
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold text-dark-green">
            Dr. Milletz Color Template
          </h2>
          <p className="mt-2 text-sm text-dark-green/75">
            Active theme tokens configured in CSS variables and Tailwind CSS for
            all upcoming storefront and admin modules.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BRAND_COLORS.map((token) => (
            <div
              key={token.id}
              className="flex flex-col overflow-hidden rounded-xl border border-beige-border bg-warm-ivory/40"
            >
              <div
                className="flex h-24 items-end justify-between border-b border-beige-border p-3.5"
                style={{ backgroundColor: token.hex, color: token.textHex }}
              >
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {token.role}
                </span>
                <span className="font-mono text-xs font-medium opacity-90">
                  {token.hex}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="text-sm font-bold text-dark-green">
                    {token.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-dark-green/70">
                    {token.description}
                  </p>
                </div>
                <p className="mt-3 font-mono text-[11px] text-muted-gold-dark">
                  {token.cssVar}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
