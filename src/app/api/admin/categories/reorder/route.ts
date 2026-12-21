import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { categoryReorderSchema } from "@/lib/security/validators";

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = categoryReorderSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success || new Set(parsed.data.ids).size !== parsed.data.ids.length) {
    return Response.json({ error: "Invalid category order" }, { status: 400 });
  }

  const client = createAdminClient();
  if (!client) {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }

  const { data: categories, error: fetchError } = await client
    .from("categories")
    .select("id");
  if (fetchError) {
    return Response.json({ error: fetchError.message }, { status: 500 });
  }

  const currentIds = new Set(
    (categories ?? []).map((category: { id: string }) => category.id)
  );
  if (
    parsed.data.ids.length !== currentIds.size ||
    parsed.data.ids.some((id) => !currentIds.has(id))
  ) {
    return Response.json(
      { error: "Categories changed. Reload and try again." },
      { status: 409 }
    );
  }

  for (const [sort_order, id] of parsed.data.ids.entries()) {
    const { error } = await client
      .from("categories")
      .update({ sort_order })
      .eq("id", id)
      .select("id")
      .single();

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "reorder_categories",
    entityType: "category",
    entityId: "all",
    metadata: { orderedIds: parsed.data.ids },
  });

  return Response.json({ updated: true });
}
