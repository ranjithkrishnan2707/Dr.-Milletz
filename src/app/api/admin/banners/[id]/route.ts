import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { bannerInputSchema } from "@/lib/security/validators";
import { sanitizeText } from "@/lib/security/sanitize";

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const parsed = bannerInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid banner update" }, { status: 400 });
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const b = parsed.data;
  const { data, error } = await client
    .from("banners")
    .update({
      title: sanitizeText(b.title, 160),
      subtitle: sanitizeText(b.subtitle, 400),
      badge_text: b.badge_text ? sanitizeText(b.badge_text, 80) : null,
      cta_label: sanitizeText(b.cta_label, 60),
      cta_href: b.cta_href,
      image_url: b.image_url ?? null,
      placement: b.placement,
      sort_order: b.sort_order,
      is_active: b.is_active,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "update_banner",
    entityType: "banner",
    entityId: id,
  });

  return Response.json({ banner: data });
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

  const { error } = await client.from("banners").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "delete_banner",
    entityType: "banner",
    entityId: id,
  });

  return Response.json({ deleted: true });
}
