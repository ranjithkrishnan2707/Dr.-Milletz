import type { NextRequest } from "next/server";
import { getProducts } from "@/lib/db/catalog";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const categorySlug = searchParams.get("category") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const minPriceRaw = searchParams.get("minPrice");
  const maxPriceRaw = searchParams.get("maxPrice");
  const inStockOnly = searchParams.get("inStock") === "true";
  const bestSeller = searchParams.get("bestSeller") === "true";
  const newArrival = searchParams.get("newArrival") === "true";
  const healthMix = searchParams.get("healthMix") === "true";
  const all = searchParams.get("all") === "true";
  const sortParam = searchParams.get("sort");
  const page = Number(searchParams.get("page") ?? "1") || 1;
  const limit = Number(searchParams.get("limit") ?? "12") || 12;

  const sort =
    sortParam === "price_asc" ||
    sortParam === "price_desc" ||
    sortParam === "popularity"
      ? sortParam
      : "newest";

  const result = await getProducts({
    categorySlug,
    search,
    minPrice: minPriceRaw ? Number(minPriceRaw) : undefined,
    maxPrice: maxPriceRaw ? Number(maxPriceRaw) : undefined,
    inStockOnly,
    bestSeller,
    newArrival,
    healthMix,
    all,
    sort,
    page,
    limit,
  });

  return Response.json(result);
}
