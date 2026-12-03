import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { orderUpdateSchema } from "@/lib/security/validators";
import { enqueueOrderExcelSync } from "@/lib/export/sync-queue";

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const parsed = orderUpdateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json({ error: "Invalid order update" }, { status: 400 });
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  let packPendingOrder = false;
  if (
    parsed.data.status === undefined &&
    parsed.data.tracking_number
  ) {
    const { data: currentOrder, error: currentOrderError } = await client
      .from("orders")
      .select("status")
      .eq("id", id)
      .maybeSingle();

    if (currentOrderError) {
      return Response.json({ error: currentOrderError.message }, { status: 500 });
    }
    if (!currentOrder) {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }
    packPendingOrder = currentOrder.status === "Pending";
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  const statusToSave =
    parsed.data.status ?? (packPendingOrder ? "Packed" : undefined);
  if (statusToSave !== undefined) {
    updates.status = statusToSave;
  }
  if (parsed.data.tracking_number !== undefined) {
    updates.tracking_number = parsed.data.tracking_number || null;
  }

  const { data, error } = await client
    .from("orders")
    .update(updates)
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
    action:
      parsed.data.status !== undefined
        ? "update_order_status"
        : "update_order_tracking_number",
    entityType: "order",
    entityId: id,
    metadata: {
      orderNumber: data.order_number,
      ...(statusToSave !== undefined ? { status: statusToSave } : {}),
      ...(parsed.data.tracking_number !== undefined
        ? { trackingNumber: parsed.data.tracking_number || null }
        : {}),
    },
  });

  if (statusToSave !== undefined) {
    void enqueueOrderExcelSync(id, {
      orderNumber: data.order_number,
      status: statusToSave,
      updatedAt: data.updated_at,
    });
  }

  return Response.json({ order: data });
}
