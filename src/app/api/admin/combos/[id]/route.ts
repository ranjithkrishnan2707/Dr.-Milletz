import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { comboInputSchema } from "@/lib/security/validators";
import { sanitizeText, slugify } from "@/lib/security/sanitize";

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const parsed = comboInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid combo update" }, { status: 400 });
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const c = parsed.data;
  const { data: combo, error } = await client
    .from("combos")
    .update({
      name: sanitizeText(c.name, 160),
      slug: slugify(c.slug ?? c.name),
      description: sanitizeText(c.description, 2000),
      image_url: c.image_url ?? null,
      original_price_inr: c.original_price_inr,
      combo_price_inr: Math.min(c.original_price_inr, c.combo_price_inr),
      is_featured: c.is_featured,
      is_active: c.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !combo) {
    return Response.json(
      { error: error?.message ?? "Failed to update combo" },
      { status: 400 }
    );
  }

  await client.from("combo_items").delete().eq("combo_id", id);
  await client.from("combo_items").insert(
    c.items.map((item) => ({
      combo_id: id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
    }))
  );

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "update_combo",
    entityType: "combo",
    entityId: id,
  });

  return Response.json({ combo });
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

  const { error } = await client.from("combos").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "delete_combo",
    entityType: "combo",
    entityId: id,
  });

  return Response.json({ deleted: true });
}
