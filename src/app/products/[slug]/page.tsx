import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ProductDetailClient } from "@/components/shop/ProductDetailClient";
import {
  getCategories,
  getProductBySlug,
  getSiteSettings,
} from "@/lib/db/catalog";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProductBySlug(slug);
  if (!product) {
    return { title: "Product" };
  }

  return {
    title: product.name,
    description: product.short_description,
    openGraph: {
      title: product.name,
      description: product.short_description,
      images: product.images.length > 0 ? [product.images[0]] : undefined,
    },
  };
}

async function ProductPageContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const [{ settings }, { categories }, { product, reviews, relatedProducts, dbConnected }] =
    await Promise.all([
      getSiteSettings(),
      getCategories(),
      getProductBySlug(slug),
    ]);

  if (!dbConnected) {
    return (
      <>
        <AnnouncementBar
          text={settings.announcement_text}
          active={settings.announcement_active}
        />
        <SiteHeader categories={categories} />
        <main className="flex flex-1 items-center justify-center bg-warm-ivory px-4 py-20">
          <div className="max-w-lg rounded-2xl border border-beige-border bg-card-white p-8 text-center">
            <h1 className="font-serif text-2xl font-bold text-dark-green">
              Database Connection Required
            </h1>
            <p className="mt-2 text-sm text-dark-green/75">
              Connect MongoDB to view product
              details from your live catalog.
            </p>
          </div>
        </main>
        <SiteFooter settings={settings} />
      </>
    );
  }

  if (!product) {
    notFound();
  }

  const defaultVariant =
    product.variants.find((v) => v.is_default) ?? product.variants[0];

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images,
    description: product.short_description,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: "Dr. Milletz",
    },
    offers: defaultVariant
      ? {
          "@type": "Offer",
          priceCurrency: "INR",
          price: defaultVariant.discounted_price_inr,
          availability:
            defaultVariant.stock_qty > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        }
      : undefined,
    aggregateRating:
      product.review_count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: product.avg_rating,
            reviewCount: product.review_count,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <AnnouncementBar
        text={settings.announcement_text}
        active={settings.announcement_active}
      />
      <SiteHeader categories={categories} />
      <main className="flex-1 bg-warm-ivory">
        <ProductDetailClient
          product={product}
          initialReviews={reviews}
          relatedProducts={relatedProducts}
        />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center py-20 text-sm text-dark-green/70">
            Loading product details...
          </div>
        }
      >
        <ProductPageContent paramsPromise={params} />
      </Suspense>
    </div>
  );
}
