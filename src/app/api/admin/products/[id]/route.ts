import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { productInputSchema } from "@/lib/security/validators";
import { sanitizeText, slugify } from "@/lib/security/sanitize";

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product update" },
      { status: 400 }
    );
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const p = parsed.data;
  const { data: updated, error } = await client
    .from("products")
    .update({
      sku: sanitizeText(p.sku, 60).toUpperCase(),
      name: sanitizeText(p.name, 180),
      slug: slugify(p.slug ?? p.name),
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
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !updated) {
    return Response.json(
      { error: error?.message ?? "Product update failed" },
      { status: 400 }
    );
  }

  // Replace variants atomically for simplicity and consistency
  await client.from("product_variants").delete().eq("product_id", id);
  await client.from("product_variants").insert(
    p.variants.map((v, idx) => ({
      product_id: id,
      weight_label: sanitizeText(v.weight_label, 40),
      sku_suffix: sanitizeText(v.sku_suffix ?? "", 30),
      original_price_inr: v.original_price_inr,
      discounted_price_inr: Math.min(v.original_price_inr, v.discounted_price_inr),
      stock_qty: v.stock_qty,
      is_default: idx === 0 ? true : v.is_default,
      sort_order: v.sort_order ?? idx,
    }))
  );

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "update_product",
    entityType: "product",
    entityId: id,
    metadata: { name: updated.name },
  });

  return Response.json({ product: updated });
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { error } = await client.from("products").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "delete_product",
    entityType: "product",
    entityId: id,
  });

  return Response.json({ deleted: true });
}
