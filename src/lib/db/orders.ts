import crypto from "node:crypto";
import { createAdminClient } from "@/lib/mongodb/admin";
import { getSiteSettings } from "@/lib/db/catalog";
import {
  normalizeEmail,
  normalizeMobile,
  sanitizeText,
} from "@/lib/security/sanitize";
import { enqueueOrderExcelSync } from "@/lib/export/sync-queue";
import type { Coupon, Order } from "@/types/ecommerce";

export interface CheckoutOrderPayload {
  customerName: string;
  customerMobile: string;
  customerEmail: string;
  addressLine: string;
  houseFlat?: string;
  street?: string;
  area?: string;
  city: string;
  district?: string;
  state: string;
  pinCode: string;
  latitude?: number | null;
  longitude?: number | null;
  orderNotes?: string;
  couponCode?: string | null;
  items: {
    itemType: "product" | "combo";
    productId?: string;
    variantId?: string;
    comboId?: string;
    quantity: number;
  }[];
}

export function computeCouponDiscount(
  coupon: Coupon,
  subtotalInr: number
): { valid: boolean; discountInr: number; reason?: string } {
  if (!coupon.is_active) {
    return { valid: false, discountInr: 0, reason: "Coupon is inactive" };
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return { valid: false, discountInr: 0, reason: "Coupon has expired" };
  }
  if (
    coupon.usage_limit !== null &&
    coupon.used_count >= coupon.usage_limit
  ) {
    return { valid: false, discountInr: 0, reason: "Coupon usage limit reached" };
  }
  if (subtotalInr < Number(coupon.min_order_inr)) {
    return {
      valid: false,
      discountInr: 0,
      reason: `Minimum order of ₹${Number(coupon.min_order_inr).toFixed(0)} required`,
    };
  }

  let discount =
    coupon.discount_type === "percentage"
      ? (subtotalInr * Number(coupon.discount_value)) / 100
      : Number(coupon.discount_value);

  if (coupon.max_discount_inr !== null) {
    discount = Math.min(discount, Number(coupon.max_discount_inr));
  }

  discount = Math.min(subtotalInr, Math.round(discount * 100) / 100);
  return { valid: true, discountInr: discount };
}

function generateOrderNumber(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}`;
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `DRM-${datePart}-${randomPart}`;
}

export async function createGuestOrder(
  payload: CheckoutOrderPayload
): Promise<{
  order?: Order;
  error?: string;
  statusCode: number;
}> {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return {
      error: "Database is not configured yet. Connect MongoDB credentials first.",
      statusCode: 503,
    };
  }

  const { settings } = await getSiteSettings();
  const stockDeductions = new Map<string, number>();
  const resolvedItems: {
    item_type: "product" | "combo";
    product_id: string | null;
    variant_id: string | null;
    combo_id: string | null;
    item_name: string;
    weight_label: string;
    unit_price_inr: number;
    quantity: number;
    line_total_inr: number;
  }[] = [];

  let subtotalInr = 0;

  for (const item of payload.items) {
    if (item.itemType === "product") {
      if (!item.productId || !item.variantId) {
        return { error: "Invalid product item selection", statusCode: 400 };
      }

      const { data: variant } = await adminClient
        .from("product_variants")
        .select("*, products(id, name, is_active)")
        .eq("id", item.variantId)
        .eq("product_id", item.productId)
        .maybeSingle();

      const productRow = variant?.products as Record<string, unknown> | null;
      if (!variant || !productRow || !productRow.is_active) {
        return { error: "Selected product is unavailable", statusCode: 400 };
      }

      const prevNeeded = stockDeductions.get(variant.id) ?? 0;
      const totalNeeded = prevNeeded + item.quantity;
      if (Number(variant.stock_qty) < totalNeeded) {
        return {
          error: `Insufficient stock for ${String(productRow.name)} (${String(
            variant.weight_label
          )})`,
          statusCode: 409,
        };
      }

      stockDeductions.set(variant.id, totalNeeded);
      const unitPrice = Number(variant.discounted_price_inr);
      const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
      subtotalInr += lineTotal;

      resolvedItems.push({
        item_type: "product",
        product_id: String(productRow.id),
        variant_id: String(variant.id),
        combo_id: null,
        item_name: String(productRow.name),
        weight_label: String(variant.weight_label),
        unit_price_inr: unitPrice,
        quantity: item.quantity,
        line_total_inr: lineTotal,
      });
    } else {
      if (!item.comboId) {
        return { error: "Invalid combo selection", statusCode: 400 };
      }

      const { data: combo } = await adminClient
        .from("combos")
        .select("*, combo_items(*, product_variants(id, stock_qty, weight_label))")
        .eq("id", item.comboId)
        .eq("is_active", true)
        .maybeSingle();

      if (!combo) {
        return { error: "Selected combo offer is unavailable", statusCode: 400 };
      }

      const comboItems = Array.isArray(combo.combo_items)
        ? (combo.combo_items as Record<string, unknown>[])
        : [];

      for (const ci of comboItems) {
        const variant = ci.product_variants as Record<string, unknown> | null;
        if (!variant) {
          return { error: "Combo item variant missing", statusCode: 400 };
        }
        const variantId = String(variant.id);
        const requiredQty = Number(ci.quantity ?? 1) * item.quantity;
        const prevNeeded = stockDeductions.get(variantId) ?? 0;
        if (Number(variant.stock_qty ?? 0) < prevNeeded + requiredQty) {
          return {
            error: `Insufficient stock for combo "${String(combo.name)}"`,
            statusCode: 409,
          };
        }
        stockDeductions.set(variantId, prevNeeded + requiredQty);
      }

      const unitPrice = Number(combo.combo_price_inr);
      const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
      subtotalInr += lineTotal;

      resolvedItems.push({
        item_type: "combo",
        product_id: null,
        variant_id: null,
        combo_id: String(combo.id),
        item_name: String(combo.name),
        weight_label: "Combo Pack",
        unit_price_inr: unitPrice,
        quantity: item.quantity,
        line_total_inr: lineTotal,
      });
    }
  }

  subtotalInr = Math.round(subtotalInr * 100) / 100;

  let discountInr = 0;
  let appliedCoupon: Coupon | null = null;
  const requestedCoupon = payload.couponCode?.trim().toUpperCase();

  if (requestedCoupon) {
    const { data: couponRow } = await adminClient
      .from("coupons")
      .select("*")
      .ilike("code", requestedCoupon)
      .maybeSingle();

    if (!couponRow) {
      return { error: "Invalid coupon code", statusCode: 400 };
    }

    const evaluation = computeCouponDiscount(
      couponRow as Coupon,
      subtotalInr
    );
    if (!evaluation.valid) {
      return {
        error: evaluation.reason ?? "Coupon cannot be applied",
        statusCode: 400,
      };
    }

    discountInr = evaluation.discountInr;
    appliedCoupon = couponRow as Coupon;
  }

  const netAfterDiscount = Math.max(0, subtotalInr - discountInr);
  const shippingInr =
    netAfterDiscount >= settings.free_shipping_threshold_inr
      ? 0
      : settings.flat_shipping_fee_inr;
  const totalInr = Math.round((netAfterDiscount + shippingInr) * 100) / 100;

  const orderNumber = generateOrderNumber();
  const normalizedMobile = normalizeMobile(payload.customerMobile);

  const { data: insertedOrder, error: orderError } = await adminClient
    .from("orders")
    .insert({
      order_number: orderNumber,
      customer_name: sanitizeText(payload.customerName, 120),
      customer_mobile: normalizedMobile,
      customer_email: normalizeEmail(payload.customerEmail),
      address_line: sanitizeText(payload.addressLine, 300),
      house_flat: sanitizeText(payload.houseFlat ?? "", 100),
      street: sanitizeText(payload.street ?? "", 150),
      area: sanitizeText(payload.area ?? "", 150),
      city: sanitizeText(payload.city, 100),
      district: sanitizeText(payload.district ?? "", 100),
      state: sanitizeText(payload.state, 100),
      pin_code: payload.pinCode.trim(),
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      order_notes: sanitizeText(payload.orderNotes ?? "", 500),
      coupon_code: appliedCoupon ? appliedCoupon.code : null,
      subtotal_inr: subtotalInr,
      discount_inr: discountInr,
      shipping_inr: shippingInr,
      total_inr: totalInr,
      payment_method: "phase1_cod_pending",
      payment_status: "pending",
      status: "Pending",
      excel_sync_status: "pending",
    })
    .select("*")
    .single();

  if (orderError || !insertedOrder) {
    return {
      error: "Failed to save order in database",
      statusCode: 500,
    };
  }

  const orderId = String(insertedOrder.id);

  await adminClient.from("order_items").insert(
    resolvedItems.map((item) => ({
      order_id: orderId,
      ...item,
    }))
  );

  // Decrement stock for each ordered variant
  for (const [variantId, qty] of stockDeductions.entries()) {
    const { data: currentVar } = await adminClient
      .from("product_variants")
      .select("stock_qty")
      .eq("id", variantId)
      .maybeSingle();

    if (currentVar) {
      const nextStock = Math.max(0, Number(currentVar.stock_qty) - qty);
      await adminClient
        .from("product_variants")
        .update({ stock_qty: nextStock })
        .eq("id", variantId);
    }
  }

  if (appliedCoupon) {
    await adminClient
      .from("coupons")
      .update({ used_count: Number(appliedCoupon.used_count) + 1 })
      .eq("id", appliedCoupon.id);
  }

  // Enqueue reliable background spreadsheet sync (never blocks or rolls back order)
  void enqueueOrderExcelSync(orderId, {
    orderNumber,
    customerName: insertedOrder.customer_name,
    customerMobile: normalizedMobile,
    customerEmail: insertedOrder.customer_email,
    totalInr,
    items: resolvedItems,
    createdAt: insertedOrder.created_at,
  });

  return {
    statusCode: 201,
    order: {
      ...(insertedOrder as Order),
      items: resolvedItems.map((it, idx) => ({
        id: `${orderId}-${idx}`,
        order_id: orderId,
        ...it,
      })),
    },
  };
}

export async function trackOrderByNumberAndMobile(
  orderNumber: string,
  mobile: string
): Promise<{ order: Order | null; dbConnected: boolean }> {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return { order: null, dbConnected: false };
  }

  const normalized = normalizeMobile(mobile);
  const cleanOrderNum = orderNumber.trim().toUpperCase();

  const { data, error } = await adminClient
    .from("orders")
    .select("*, order_items(*)")
    .eq("order_number", cleanOrderNum)
    .eq("customer_mobile", normalized)
    .maybeSingle();

  if (error || !data) {
    return { order: null, dbConnected: !error };
  }

  return {
    dbConnected: true,
    order: {
      ...(data as Order),
      items: (data.order_items ?? []) as Order["items"],
    },
  };
}
