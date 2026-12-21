import { createPublicClient } from "@/lib/mongodb/public";
import type {
  Banner,
  Category,
  Combo,
  ComboItem,
  Product,
  ProductVariant,
  Review,
  SiteSettings,
} from "@/types/ecommerce";
import { DEFAULT_POLICY_DOCUMENTS } from "@/lib/policies";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: "default",
  brand_name: "Dr. Milletz",
  tagline: "Gift From Mother Nature",
  announcement_text:
    "Free Shipping on orders above ₹499 | Pure Homemade Millet & Traditional Health Mixes",
  announcement_active: true,
  free_shipping_threshold_inr: 499,
  flat_shipping_fee_inr: 49,
  contact_email: "sujithranehrudoss@gmail.com",
  contact_phone: "+91 72007 90247",
  whatsapp_number: "+91 72007 90247",
  business_address: "Hosur, Tamil Nadu, India",
  instagram_url: "https://instagram.com/drmilletz",
  youtube_url: "",
  facebook_url: "",
  why_choose_us: [
    {
      title: "100% Homemade Craft",
      description:
        "Prepared in small hygienic batches preserving traditional nutrition and aroma.",
    },
    {
      title: "No Preservatives",
      description:
        "Zero artificial colors, synthetic flavors, or chemical preservatives.",
    },
    {
      title: "No White Sugar",
      description:
        "Crafted without refined white sugar for clean everyday nourishment.",
    },
    {
      title: "Farm-Sourced Botanicals",
      description:
        "Carefully cleaned grains, nuts, herbs, and spices sourced from trusted growers.",
    },
  ],
  ingredients_quality: [
    {
      title: "Triple-Cleaned Raw Ingredients",
      detail:
        "Every grain, seed, and herb undergoes sorting, sun-drying, and slow roasting.",
    },
    {
      title: "Traditional Stone-Inspired Milling",
      detail:
        "Fine-milled for smooth mixing and rich authentic taste in every spoon.",
    },
    {
      title: "Batch-Tracked Freshness",
      detail:
        "Packed in food-grade resealable pouches to lock in aroma and shelf stability.",
    },
  ],
  about_brand: {
    headline: "Gift From Mother Nature",
    image_url: "/images/products/paruthi-paal-mix-200g.jpg",
    story:
      "Dr. Milletz brings time-honored South Indian kitchen wisdom into modern homes with wholesome millet mixes, herbal instant drinks, malts, and traditional masalas made without preservatives or refined white sugar.",
    
  },
  policy_documents: DEFAULT_POLICY_DOCUMENTS,
};

function mapProductRow(row: Record<string, unknown>): Product {
  const rawVariants = Array.isArray(row.product_variants)
    ? (row.product_variants as Record<string, unknown>[])
    : [];

  const variants: ProductVariant[] = rawVariants
    .map((v) => ({
      id: String(v.id),
      product_id: String(v.product_id),
      weight_label: String(v.weight_label ?? "200g"),
      sku_suffix: String(v.sku_suffix ?? ""),
      original_price_inr: Number(v.original_price_inr ?? 0),
      discounted_price_inr: Number(v.discounted_price_inr ?? 0),
      stock_qty: Number(v.stock_qty ?? 0),
      is_default: Boolean(v.is_default),
      sort_order: Number(v.sort_order ?? 0),
    }))
    .sort((a, b) => a.sort_order - b.sort_order);

  const catObj =
    row.categories && typeof row.categories === "object"
      ? (row.categories as Record<string, unknown>)
      : null;

  return {
    id: String(row.id),
    sku: String(row.sku ?? ""),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    category_id: row.category_id ? String(row.category_id) : null,
    category: catObj
      ? {
          id: String(catObj.id),
          name: String(catObj.name ?? ""),
          slug: String(catObj.slug ?? ""),
          description: catObj.description ? String(catObj.description) : null,
          image_url: catObj.image_url ? String(catObj.image_url) : null,
          sort_order: Number(catObj.sort_order ?? 0),
          is_active: Boolean(catObj.is_active ?? true),
        }
      : null,
    short_description: String(row.short_description ?? ""),
    description: String(row.description ?? ""),
    ingredients: String(row.ingredients ?? ""),
    preparation_instructions: String(row.preparation_instructions ?? ""),
    storage_instructions: String(row.storage_instructions ?? ""),
    nutritional_info: Array.isArray(row.nutritional_info)
      ? (row.nutritional_info as { nutrient: string; value: string }[])
      : [],
    benefits: Array.isArray(row.benefits)
      ? (row.benefits as string[])
      : [],
    images: Array.isArray(row.images) ? (row.images as string[]) : [],
    is_featured: Boolean(row.is_featured),
    is_best_seller: Boolean(row.is_best_seller),
    is_new_arrival: Boolean(row.is_new_arrival),
    is_health_mix: Boolean(row.is_health_mix),
    is_active: Boolean(row.is_active ?? true),
    avg_rating: Number(row.avg_rating ?? 0),
    review_count: Number(row.review_count ?? 0),
    variants,
    created_at: String(row.created_at ?? ""),
  };
}

export async function getSiteSettings(): Promise<{
  settings: SiteSettings;
  dbConnected: boolean;
}> {
  const client = createPublicClient();
  if (!client) {
    return { settings: DEFAULT_SITE_SETTINGS, dbConnected: false };
  }

  try {
    const { data, error } = await client
      .from("site_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data) {
      return { settings: DEFAULT_SITE_SETTINGS, dbConnected: !error };
    }

    return {
      dbConnected: true,
      settings: {
        ...DEFAULT_SITE_SETTINGS,
        ...data,
        free_shipping_threshold_inr: Number(
          data.free_shipping_threshold_inr ?? 499
        ),
        flat_shipping_fee_inr: Number(data.flat_shipping_fee_inr ?? 49),
      },
    };
  } catch {
    return { settings: DEFAULT_SITE_SETTINGS, dbConnected: false };
  }
}

export async function getCategories(): Promise<{
  categories: Category[];
  dbConnected: boolean;
}> {
  const client = createPublicClient();
  if (!client) {
    return { categories: [], dbConnected: false };
  }

  try {
    const { data, error } = await client
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data) {
      return { categories: [], dbConnected: false };
    }

    return {
      dbConnected: true,
      categories: data as Category[],
    };
  } catch {
    return { categories: [], dbConnected: false };
  }
}

export interface ProductQueryFilters {
  categorySlug?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  healthMix?: boolean;
  featured?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "popularity";
  page?: number;
  limit?: number;
  all?: boolean;
}

export async function getProducts(
  filters: ProductQueryFilters = {}
): Promise<{
  products: Product[];
  total: number;
  dbConnected: boolean;
}> {
  const client = createPublicClient();
  if (!client) {
    return { products: [], total: 0, dbConnected: false };
  }

  try {
    let query = client
      .from("products")
      .select(
        "*, categories(*), product_variants(*)",
        { count: "exact" }
      )
      .eq("is_active", true);

    if (filters.bestSeller) query = query.eq("is_best_seller", true);
    if (filters.newArrival) query = query.eq("is_new_arrival", true);
    if (filters.healthMix) query = query.eq("is_health_mix", true);
    if (filters.featured) query = query.eq("is_featured", true);
    if (filters.search?.trim()) {
      const term = filters.search.trim().replace(/[%_]/g, "");
      query = query.or(
        `name.ilike.%${term}%,short_description.ilike.%${term}%,ingredients.ilike.%${term}%`
      );
    }

    const { data, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error || !data) {
      return { products: [], total: 0, dbConnected: false };
    }

    let items = (data as Record<string, unknown>[]).map(mapProductRow);

    if (filters.categorySlug && filters.categorySlug !== "all") {
      items = items.filter((p) => p.category?.slug === filters.categorySlug);
    }

    if (filters.inStockOnly) {
      items = items.filter((p) =>
        p.variants.some((v) => v.stock_qty > 0)
      );
    }

    if (typeof filters.minPrice === "number") {
      items = items.filter((p) =>
        p.variants.some((v) => v.discounted_price_inr >= filters.minPrice!)
      );
    }

    if (typeof filters.maxPrice === "number") {
      items = items.filter((p) =>
        p.variants.some((v) => v.discounted_price_inr <= filters.maxPrice!)
      );
    }

    const getMinPrice = (p: Product) =>
      p.variants.length > 0
        ? Math.min(...p.variants.map((v) => v.discounted_price_inr))
        : 0;

    switch (filters.sort) {
      case "price_asc":
        items.sort((a, b) => getMinPrice(a) - getMinPrice(b));
        break;
      case "price_desc":
        items.sort((a, b) => getMinPrice(b) - getMinPrice(a));
        break;
      case "popularity":
        items.sort(
          (a, b) =>
            Number(b.is_best_seller) - Number(a.is_best_seller) ||
            b.review_count - a.review_count ||
            b.avg_rating - a.avg_rating
        );
        break;
      default:
        break;
    }

    const total = items.length;
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.max(1, Math.min(48, filters.limit ?? 12));
    const paged = filters.all
      ? items
      : items.slice((page - 1) * limit, page * limit);

    return { products: paged, total, dbConnected: true };
  } catch {
    return { products: [], total: 0, dbConnected: false };
  }
}

export async function getProductBySlug(slug: string): Promise<{
  product: Product | null;
  reviews: Review[];
  relatedProducts: Product[];
  dbConnected: boolean;
}> {
  const client = createPublicClient();
  if (!client) {
    return {
      product: null,
      reviews: [],
      relatedProducts: [],
      dbConnected: false,
    };
  }

  try {
    const { data, error } = await client
      .from("products")
      .select("*, categories(*), product_variants(*)")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      return {
        product: null,
        reviews: [],
        relatedProducts: [],
        dbConnected: !error,
      };
    }

    const product = mapProductRow(data as Record<string, unknown>);

    const [{ data: reviewsData }, { data: relatedData }] = await Promise.all([
      client
        .from("reviews")
        .select("*")
        .eq("product_id", product.id)
        .eq("is_approved", true)
        .order("created_at", { ascending: false })
        .limit(30),
      client
        .from("products")
        .select("*, categories(*), product_variants(*)")
        .eq("is_active", true)
        .neq("id", product.id)
        .limit(4),
    ]);

    return {
      dbConnected: true,
      product,
      reviews: (reviewsData ?? []) as Review[],
      relatedProducts: ((relatedData ?? []) as Record<string, unknown>[]).map(
        mapProductRow
      ),
    };
  } catch {
    return {
      product: null,
      reviews: [],
      relatedProducts: [],
      dbConnected: false,
    };
  }
}

export async function getCombos(): Promise<{
  combos: Combo[];
  dbConnected: boolean;
}> {
  const client = createPublicClient();
  if (!client) {
    return { combos: [], dbConnected: false };
  }

  try {
    const { data, error } = await client
      .from("combos")
      .select(
        "*, combo_items(*, products(name), product_variants(weight_label, stock_qty))"
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error || !data) {
      return { combos: [], dbConnected: false };
    }

    const combos: Combo[] = (data as Record<string, unknown>[]).map((row) => {
      const rawItems = Array.isArray(row.combo_items)
        ? (row.combo_items as Record<string, unknown>[])
        : [];
      const items: ComboItem[] = rawItems.map((ci) => {
        const prod = ci.products as Record<string, unknown> | null;
        const variant = ci.product_variants as Record<string, unknown> | null;
        return {
          id: String(ci.id),
          combo_id: String(ci.combo_id),
          product_id: String(ci.product_id),
          variant_id: String(ci.variant_id),
          quantity: Number(ci.quantity ?? 1),
          product_name: prod?.name ? String(prod.name) : undefined,
          weight_label: variant?.weight_label
            ? String(variant.weight_label)
            : undefined,
          stock_qty:
            typeof variant?.stock_qty === "number"
              ? variant.stock_qty
              : undefined,
        };
      });

      return {
        id: String(row.id),
        name: String(row.name),
        slug: String(row.slug),
        description: String(row.description ?? ""),
        image_url: row.image_url ? String(row.image_url) : null,
        original_price_inr: Number(row.original_price_inr ?? 0),
        combo_price_inr: Number(row.combo_price_inr ?? 0),
        is_featured: Boolean(row.is_featured),
        is_active: Boolean(row.is_active),
        items,
      };
    });

    return { combos, dbConnected: true };
  } catch {
    return { combos: [], dbConnected: false };
  }
}

export async function getBanners(
  placement?: "hero" | "promo"
): Promise<Banner[]> {
  const client = createPublicClient();
  if (!client) return [];

  try {
    let query = client
      .from("banners")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (placement) {
      query = query.eq("placement", placement);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data as Banner[];
  } catch {
    return [];
  }
}

export async function getFeaturedTestimonials(): Promise<Review[]> {
  const client = createPublicClient();
  if (!client) return [];

  try {
    const { data, error } = await client
      .from("reviews")
      .select("*, products(name)")
      .eq("is_approved", true)
      .order("is_featured_testimonial", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(6);

    if (error || !data) return [];

    return (data as Record<string, unknown>[]).map((r) => {
      const prod = r.products as Record<string, unknown> | null;
      return {
        id: String(r.id),
        product_id: String(r.product_id),
        product_name: prod?.name ? String(prod.name) : undefined,
        customer_name: String(r.customer_name),
        rating: Number(r.rating),
        title: String(r.title ?? ""),
        comment: String(r.comment ?? ""),
        is_verified_purchase: Boolean(r.is_verified_purchase),
        is_featured_testimonial: Boolean(r.is_featured_testimonial),
        is_approved: Boolean(r.is_approved),
        created_at: String(r.created_at),
      };
    });
  } catch {
    return [];
  }
}
