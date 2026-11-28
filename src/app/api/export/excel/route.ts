import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { isMongoConfigured } from "@/lib/mongodb/config";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import {
  buildCatalogWorkbookBuffer,
  buildOrdersWorkbookBuffer,
  type CatalogExportRow,
} from "@/lib/export/excel";
import type { Order } from "@/types/ecommerce";

/**
 * Exports Orders or Catalog to a formatted Excel (.xlsx) workbook.
 * Supports date (`from`, `to`) and `status` filtering for orders.
 */
export async function GET(request: NextRequest) {
  await connection();

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "catalog" ? "catalog" : "orders";
  const status = searchParams.get("status");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!isMongoConfigured()) {
    const templateBuffer = await buildCatalogWorkbookBuffer([
      {
        sku: "DRM-PPM-200",
        name: "Dr. Milletz – Paruthi Paal Mix (200g)",
        category: "Health Mix",
        priceInr: 249,
        stockQty: 120,
        status: "Template",
      },
    ]);

    return new Response(Buffer.from(templateBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="dr-milletz-template.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  }

  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const client = createAdminClient();
  if (!client) {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }

  if (type === "catalog") {
    const { data } = await client
      .from("products")
      .select("sku, name, is_active, categories(name), product_variants(discounted_price_inr, stock_qty)")
      .order("created_at", { ascending: false });

    const rows: CatalogExportRow[] = ((data ?? []) as Record<string, unknown>[]).map((item: Record<string, unknown>) => {
      const cat = item.categories as unknown as { name?: string } | null;
      const vars = Array.isArray(item.product_variants)
        ? (item.product_variants as { discounted_price_inr?: number; stock_qty?: number }[])
        : [];
      const minPrice = vars.length
        ? Math.min(...vars.map((v) => Number(v.discounted_price_inr ?? 0)))
        : 0;
      const totalStock = vars.reduce(
        (sum, v) => sum + Number(v.stock_qty ?? 0),
        0
      );

      return {
        sku: String(item.sku),
        name: String(item.name),
        category: cat?.name ?? "Uncategorized",
        priceInr: minPrice,
        stockQty: totalStock,
        status: item.is_active ? "Active" : "Draft",
      };
    });

    const buffer = await buildCatalogWorkbookBuffer(rows);
    return new Response(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="dr-milletz-catalog.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  }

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

  const { data } = await query;
  const orders: Order[] = ((data ?? []) as Record<string, unknown>[]).map((o: Record<string, unknown>) => ({
    ...(o as unknown as Order),
    items: (o.order_items ?? []) as Order["items"],
  }));

  const buffer = await buildOrdersWorkbookBuffer(orders);

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "export_orders_excel",
    entityType: "order",
    metadata: { count: orders.length, status, from, to },
  });

  return new Response(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="dr-milletz-orders.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
