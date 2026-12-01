import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { productInputSchema } from "@/lib/security/validators";
import { sanitizeText, slugify } from "@/lib/security/sanitize";

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { data, error } = await client
    .from("products")
    .select("*, categories(*), product_variants(*)")
    .order("created_at", { ascending: false });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  const products = (data ?? []).map((row: Record<string, unknown>) => ({
    ...row,
    variants: Array.isArray(row.product_variants) ? row.product_variants : [],
  }));
  return Response.json({ products });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product data" },
      { status: 400 }
    );
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const p = parsed.data;
  const slug = slugify(p.slug ?? p.name);

  const { data: product, error } = await client
    .from("products")
    .insert({
      sku: sanitizeText(p.sku, 60).toUpperCase(),
      name: sanitizeText(p.name, 180),
      slug,
      category_id: p.category_id ?? null,
      short_description: sanitizeText(p.short_description, 500),
      description: sanitizeText(p.description, 5000),
      ingredients: sanitizeText(p.ingredients, 2000),
      preparation_instructions: sanitizeText(p.preparation_instructions, 2000),
      storage_instructions: sanitizeText(p.storage_instructions, 1000),
      nutritional_info: p.nutritional_info,
      benefits: p.benefits,
      images: p.images,
      is_featured: p.is_featured,
      is_best_seller: p.is_best_seller,
      is_new_arrival: p.is_new_arrival,
      is_health_mix: p.is_health_mix,
      is_active: p.is_active,
    })
    .select("*")
    .single();

  if (error || !product) {
    return Response.json(
      { error: error?.message ?? "Failed to create product" },
      { status: 400 }
    );
  }

  const { error: varErr } = await client.from("product_variants").insert(
    p.variants.map((v, idx) => ({
      product_id: product.id,
      weight_label: sanitizeText(v.weight_label, 40),
      sku_suffix: sanitizeText(v.sku_suffix ?? "", 30),
      original_price_inr: v.original_price_inr,
      discounted_price_inr: Math.min(v.original_price_inr, v.discounted_price_inr),
      stock_qty: v.stock_qty,
      is_default: idx === 0 ? true : v.is_default,
      sort_order: v.sort_order ?? idx,
    }))
  );

  if (varErr) {
    return Response.json({ error: varErr.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "create_product",
    entityType: "product",
    entityId: String(product.id),
    metadata: { name: product.name, sku: product.sku },
  });

  return Response.json({ product }, { status: 201 });
}
