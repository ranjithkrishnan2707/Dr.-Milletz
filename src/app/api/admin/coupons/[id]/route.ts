import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { couponInputSchema } from "@/lib/security/validators";
import { sanitizeText } from "@/lib/security/sanitize";

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const parsed = couponInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid coupon update" }, { status: 400 });
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const c = parsed.data;
  const { data, error } = await client
    .from("coupons")
    .update({
      code: sanitizeText(c.code, 40).toUpperCase(),
      description: sanitizeText(c.description, 300),
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_inr: c.min_order_inr,
      max_discount_inr: c.max_discount_inr ?? null,
      usage_limit: c.usage_limit ?? null,
      expires_at: c.expires_at ?? null,
      is_active: c.is_active,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "update_coupon",
    entityType: "coupon",
    entityId: id,
  });

  return Response.json({ coupon: data });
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

  const { error } = await client.from("coupons").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "delete_coupon",
    entityType: "coupon",
    entityId: id,
  });

  return Response.json({ deleted: true });
}
