import type { ReactNode } from "react";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getCategories, getSiteSettings } from "@/lib/db/catalog";
import type { SiteSettings } from "@/types/ecommerce";

interface InfoPageShellProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  settings?: SiteSettings;
}

export async function InfoPageShell({
  eyebrow,
  title,
  subtitle,
  children,
  settings: suppliedSettings,
}: InfoPageShellProps) {
  const [settings, { categories }] = await Promise.all([
    suppliedSettings
      ? Promise.resolve(suppliedSettings)
      : getSiteSettings().then(({ settings: loadedSettings }) => loadedSettings),
    getCategories(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar
        text={settings.announcement_text}
        active={settings.announcement_active}
      />
      <SiteHeader categories={categories} />
      <main className="flex-1 bg-warm-ivory py-8 sm:py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="border-b border-beige-border pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
              {eyebrow}
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-dark-green sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm text-dark-green/75">{subtitle}</p>
            )}
          </div>
          <div className="mt-6 space-y-6 rounded-2xl border border-beige-border bg-card-white p-4 text-sm leading-relaxed text-dark-green/85 sm:mt-8 sm:p-8">
            {children}
          </div>
        </div>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
