import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { bannerReorderSchema } from "@/lib/security/validators";

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bannerReorderSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json({ error: "Invalid carousel order" }, { status: 400 });
  }
  if (new Set(parsed.data.ids).size !== parsed.data.ids.length) {
    return Response.json({ error: "Invalid carousel order" }, { status: 400 });
  }

  const client = createAdminClient();
  if (!client) {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }

  const { data: heroBanners, error: fetchError } = await client
    .from("banners")
    .select("id")
    .eq("placement", "hero");

  if (fetchError) {
    return Response.json({ error: fetchError.message }, { status: 500 });
  }

  const currentIds = new Set(
    (heroBanners ?? []).map((banner: { id: string }) => banner.id)
  );
  if (
    parsed.data.ids.length !== currentIds.size ||
    parsed.data.ids.some((id) => !currentIds.has(id))
  ) {
    return Response.json(
      { error: "Carousel images changed. Reload and try again." },
      { status: 409 }
    );
  }

  for (const [sort_order, id] of parsed.data.ids.entries()) {
    const { error } = await client
      .from("banners")
      .update({ sort_order })
      .eq("id", id)
      .eq("placement", "hero")
      .select("id")
      .single();

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "reorder_banners",
    entityType: "banner",
    entityId: "hero",
    metadata: { orderedIds: parsed.data.ids },
  });

  return Response.json({ updated: true });
}
