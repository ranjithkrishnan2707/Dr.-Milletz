import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ProductCard } from "@/components/shop/ProductCard";
import { formatCategoryName } from "@/lib/format-category-name";
import { getCategories, getProducts, getSiteSettings } from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Shop by Category",
};

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ settings }, { categories, dbConnected }, { products }] =
    await Promise.all([
      getSiteSettings(),
      getCategories(),
      getProducts({ categorySlug: slug, all: true }),
    ]);
  const category = categories.find((item) => item.slug === slug);

  if (dbConnected && !category) notFound();
  const categoryName = category ? formatCategoryName(category.name) : "";

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar
        text={settings.announcement_text}
        active={settings.announcement_active}
      />
      <SiteHeader categories={categories} />
      <main className="flex-1 bg-warm-ivory py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {!dbConnected ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-beige-border bg-card-white p-8 text-center">
              <h1 className="font-serif text-2xl font-bold text-dark-green">
                Database Connection Required
              </h1>
              <p className="mt-2 text-sm text-dark-green/75">
                Connect the catalog database to view this category.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-8 border-b border-beige-border pb-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                  Shop by Category
                </p>
                <h1 className="mt-1 font-serif text-3xl font-bold text-dark-green sm:text-4xl">
                  {categoryName}
                </h1>
                {category?.description && (
                  <p className="mt-2 max-w-3xl text-sm text-dark-green/75">
                    {category.description}
                  </p>
                )}
              </div>
              {products.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-beige-border bg-card-white p-6 text-sm text-dark-green/70">
                  No products are currently listed in this category.
                </p>
              )}
            </>
          )}
        </div>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
