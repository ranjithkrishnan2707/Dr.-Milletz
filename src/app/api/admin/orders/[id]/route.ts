import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { orderStatusUpdateSchema } from "@/lib/security/validators";
import { enqueueOrderExcelSync } from "@/lib/export/sync-queue";

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const parsed = orderStatusUpdateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json({ error: "Invalid order status" }, { status: 400 });
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { data, error } = await client
    .from("orders")
    .update({
      status: parsed.data.status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return Response.json(
      { error: error?.message ?? "Order update failed" },
      { status: 400 }
    );
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "update_order_status",
    entityType: "order",
    entityId: id,
    metadata: { orderNumber: data.order_number, status: parsed.data.status },
  });

  void enqueueOrderExcelSync(id, {
    orderNumber: data.order_number,
    status: parsed.data.status,
    updatedAt: data.updated_at,
  });

  return Response.json({ order: data });
}
