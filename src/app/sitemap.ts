import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/db/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://drmilletz.com";

  const staticRoutes = [
    "",
    "/shop",
    "/combos",
    "/track-order",
    "/about",
    "/contact",
    "/faq",
    "/policies/shipping",
    "/policies/privacy",
    "/policies/terms",
    "/policies/cancellation",
    "/policies/refund",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const { products } = await getProducts({ limit: 48 });
  const productRoutes = products.map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
    lastModified: product.created_at ? new Date(product.created_at) : new Date(),
  }));

  return [...staticRoutes, ...productRoutes];
}
