import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin } from "@/lib/security/admin-auth";

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const client = createAdminClient();
  if (!client) {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }

  const todayIso = new Date();
  todayIso.setHours(0, 0, 0, 0);

  const [
    { data: orders },
    { count: totalProducts },
    { data: lowStockVariants },
    { data: syncJobs },
    { data: auditLogs },
  ] = await Promise.all([
    client
      .from("orders")
      .select("id, total_inr, status, created_at"),
    client
      .from("products")
      .select("id", { count: "exact", head: true }),
    client
      .from("product_variants")
      .select("id, weight_label, stock_qty, products(name, sku)")
      .lte("stock_qty", 15)
      .order("stock_qty", { ascending: true })
      .limit(20),
    client
      .from("sync_jobs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(25),
    client
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  const allOrders = (orders ?? []) as Record<string, unknown>[];
  const todaysOrders = allOrders.filter(
    (o: Record<string, unknown>) => new Date(String(o.created_at)) >= todayIso
  );
  const nonCancelled = allOrders.filter((o: Record<string, unknown>) => o.status !== "Cancelled");
  const totalSalesInr = nonCancelled.reduce(
    (sum: number, o: Record<string, unknown>) => sum + Number(o.total_inr ?? 0),
    0
  );
  const pendingOrders = allOrders.filter((o: Record<string, unknown>) =>
    ["Pending", "Confirmed", "Processing", "Packed", "Shipped"].includes(
      String(o.status)
    )
  ).length;
  const completedOrders = allOrders.filter(
    (o: Record<string, unknown>) => o.status === "Delivered"
  ).length;

  return Response.json({
    kpis: {
      totalOrders: allOrders.length,
      todaysOrders: todaysOrders.length,
      totalSalesInr: Math.round(totalSalesInr * 100) / 100,
      pendingOrders,
      completedOrders,
      totalProducts: totalProducts ?? 0,
      lowStockCount: (lowStockVariants ?? []).length,
    },
    lowStockVariants: lowStockVariants ?? [],
    syncJobs: syncJobs ?? [],
    auditLogs: auditLogs ?? [],
  });
}
