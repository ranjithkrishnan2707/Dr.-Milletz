import ExcelJS from "exceljs";
import type { Order } from "@/types/ecommerce";

export interface CatalogExportRow {
  sku: string;
  name: string;
  category: string;
  priceInr: number;
  stockQty: number;
  status: string;
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFAF6EE" } };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1B3B2B" },
  };
  row.border = {
    bottom: { style: "medium", color: { argb: "FFB89242" } },
  };
  row.alignment = { vertical: "middle", horizontal: "left" };
  row.height = 24;
}

/**
 * Generates a styled Dr. Milletz catalog Excel (.xlsx) buffer.
 */
export async function buildCatalogWorkbookBuffer(
  rows: readonly CatalogExportRow[]
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Dr. Milletz Admin";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Dr. Milletz Catalog");
  sheet.columns = [
    { header: "SKU", key: "sku", width: 18 },
    { header: "Product Name", key: "name", width: 34 },
    { header: "Category", key: "category", width: 22 },
    { header: "Price (INR)", key: "priceInr", width: 16 },
    { header: "Stock Qty", key: "stockQty", width: 14 },
    { header: "Status", key: "status", width: 16 },
  ];

  styleHeaderRow(sheet.getRow(1));
  rows.forEach((row) => sheet.addRow(row));

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

/**
 * Generates an Excel (.xlsx) workbook of orders with full customer, address,
 * line-item, pricing, and sync status details.
 */
export async function buildOrdersWorkbookBuffer(
  orders: readonly Order[]
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Dr. Milletz Order Sync";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Orders");
  sheet.columns = [
    { header: "Order ID", key: "orderNumber", width: 22 },
    { header: "Order Date", key: "createdAt", width: 22 },
    { header: "Customer Name", key: "customerName", width: 24 },
    { header: "Phone Number", key: "customerMobile", width: 16 },
    { header: "Email", key: "customerEmail", width: 26 },
    { header: "Full Address", key: "fullAddress", width: 45 },
    { header: "Products", key: "products", width: 38 },
    { header: "Quantities", key: "quantities", width: 18 },
    { header: "Subtotal (INR)", key: "subtotal", width: 16 },
    { header: "Shipping (INR)", key: "shipping", width: 16 },
    { header: "Discount (INR)", key: "discount", width: 16 },
    { header: "Total (INR)", key: "total", width: 16 },
    { header: "Payment Method", key: "paymentMethod", width: 18 },
    { header: "Payment Status", key: "paymentStatus", width: 16 },
    { header: "Razorpay Payment ID", key: "razorpayPaymentId", width: 24 },
    { header: "Order Status", key: "status", width: 16 },
    { header: "Sync Status", key: "syncStatus", width: 16 },
  ];

  styleHeaderRow(sheet.getRow(1));

  orders.forEach((order) => {
    const items = order.items ?? [];
    const productsSummary = items
      .map((item) =>
        item.weight_label
          ? `${item.item_name} (${item.weight_label})`
          : item.item_name
      )
      .join("; ");
    const quantitiesSummary = items
      .map((item) => `${item.quantity}`)
      .join(", ");

    const addressParts = [
      order.house_flat,
      order.street,
      order.area,
      order.address_line,
      order.city,
      order.district,
      order.state,
      order.pin_code,
    ]
      .filter((part) => Boolean(part && part.trim()))
      .join(", ");

    sheet.addRow({
      orderNumber: order.order_number,
      createdAt: new Date(order.created_at).toISOString(),
      customerName: order.customer_name,
      customerMobile: order.customer_mobile,
      customerEmail: order.customer_email,
      fullAddress: addressParts,
      products: productsSummary,
      quantities: quantitiesSummary,
      subtotal: Number(order.subtotal_inr),
      shipping: Number(order.shipping_inr),
      discount: Number(order.discount_inr),
      total: Number(order.total_inr),
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      razorpayPaymentId: order.razorpay_payment_id ?? "",
      status: order.status,
      syncStatus: order.excel_sync_status,
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}
