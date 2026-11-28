import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin } from "@/lib/security/admin-auth";

export async function GET(request: NextRequest) {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const search = searchParams.get("search")?.trim();
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  let query = client
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }
  if (from) {
    query = query.gte("created_at", `${from}T00:00:00.000Z`);
  }
  if (to) {
    query = query.lte("created_at", `${to}T23:59:59.999Z`);
  }
  if (search) {
    const clean = search.replace(/[%_]/g, "");
    query = query.or(
      `order_number.ilike.%${clean}%,customer_name.ilike.%${clean}%,customer_mobile.ilike.%${clean}%,customer_email.ilike.%${clean}%`
    );
  }

  const { data, error } = await query.limit(200);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const orders = ((data ?? []) as Record<string, unknown>[]).map((row: Record<string, unknown>) => ({
    ...row,
    items: row.order_items ?? [],
  }));

  return Response.json({ orders });
}
