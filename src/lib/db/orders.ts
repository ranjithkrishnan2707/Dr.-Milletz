import crypto from "node:crypto";
import { createAdminClient } from "@/lib/mongodb/admin";
import { getMongoDb } from "@/lib/mongodb/client";
import { getSiteSettings } from "@/lib/db/catalog";
import {
  normalizeEmail,
  normalizeMobile,
  sanitizeText,
} from "@/lib/security/sanitize";
import { enqueueOrderExcelSync } from "@/lib/export/sync-queue";
import {
  createRazorpayOrder,
  getRazorpayConfig,
} from "@/lib/payments/razorpay";
import type { Coupon, Order, OrderStatus } from "@/types/ecommerce";

export interface CheckoutOrderPayload {
  customerName: string;
  customerMobile: string;
  customerEmail?: string;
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

export interface OrderPaymentOptions {
  paymentMethod?: "cod" | "razorpay";
  paymentStatus?: "pending" | "paid" | "failed";
  orderStatus?: OrderStatus;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
}

interface ResolvedOrderLineItem {
  item_type: "product" | "combo";
  product_id: string | null;
  variant_id: string | null;
  combo_id: string | null;
  item_name: string;
  weight_label: string;
  unit_price_inr: number;
  quantity: number;
  line_total_inr: number;
}

interface PreparedOrderQuote {
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>;
  stockDeductions: Map<string, number>;
  resolvedItems: ResolvedOrderLineItem[];
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  totalInr: number;
  appliedCoupon: Coupon | null;
}

async function prepareGuestOrderQuote(
  payload: CheckoutOrderPayload
): Promise<{
  quote?: PreparedOrderQuote;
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
  const resolvedItems: ResolvedOrderLineItem[] = [];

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

  return {
    statusCode: 200,
    quote: {
      adminClient,
      stockDeductions,
      resolvedItems,
      subtotalInr,
      discountInr,
      shippingInr,
      totalInr,
      appliedCoupon,
    },
  };
}

export async function createGuestOrder(
  payload: CheckoutOrderPayload,
  paymentOptions?: OrderPaymentOptions
): Promise<{
  order?: Order;
  error?: string;
  statusCode: number;
}> {
  const prepared = await prepareGuestOrderQuote(payload);
  if (!prepared.quote) {
    return {
      error: prepared.error ?? "Unable to validate order",
      statusCode: prepared.statusCode,
    };
  }

  const {
    adminClient,
    stockDeductions,
    resolvedItems,
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr,
    appliedCoupon,
  } = prepared.quote;

  const orderNumber = generateOrderNumber();
  const normalizedMobile = normalizeMobile(payload.customerMobile);
  const paymentMethod = paymentOptions?.paymentMethod ?? "cod";
  const paymentStatus = paymentOptions?.paymentStatus ?? "pending";
  const orderStatus: OrderStatus = paymentOptions?.orderStatus ?? "Pending";

  const { data: insertedOrder, error: orderError } = await adminClient
    .from("orders")
    .insert({
      order_number: orderNumber,
      customer_name: sanitizeText(payload.customerName, 120),
      customer_mobile: normalizedMobile,
      customer_email: normalizeEmail(payload.customerEmail ?? ""),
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
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      razorpay_order_id: paymentOptions?.razorpayOrderId ?? null,
      razorpay_payment_id: paymentOptions?.razorpayPaymentId ?? null,
      status: orderStatus,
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

interface PaymentSessionDoc {
  id: string;
  razorpay_order_id: string;
  receipt: string;
  amount_paise: number;
  total_inr: number;
  currency: string;
  status: "created" | "processing" | "paid" | "failed" | "failed_after_payment";
  payload: CheckoutOrderPayload;
  order_id: string | null;
  order_number: string | null;
  razorpay_payment_id: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export async function createRazorpayCheckoutSession(
  payload: CheckoutOrderPayload
): Promise<{
  keyId?: string;
  razorpayOrderId?: string;
  amountPaise?: number;
  currency?: string;
  totalInr?: number;
  error?: string;
  statusCode: number;
}> {
  const razorpayConfig = getRazorpayConfig();
  if (!razorpayConfig) {
    return {
      error: "Razorpay payment gateway is not configured yet.",
      statusCode: 503,
    };
  }

  const db = await getMongoDb();
  if (!db) {
    return {
      error: "Database is not configured yet. Connect MongoDB credentials first.",
      statusCode: 503,
    };
  }

  const prepared = await prepareGuestOrderQuote(payload);
  if (!prepared.quote) {
    return {
      error: prepared.error ?? "Unable to validate order",
      statusCode: prepared.statusCode,
    };
  }

  const { totalInr } = prepared.quote;
  const amountPaise = Math.round(totalInr * 100);
  if (amountPaise < 100) {
    return {
      error:
        "Online payment requires a minimum payable total of ₹1.00. Use Cash on Delivery for ₹0 orders.",
      statusCode: 400,
    };
  }

  const receipt = `DRM_${Date.now()}_${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  let rzpOrder;
  try {
    rzpOrder = await createRazorpayOrder({
      amountPaise,
      currency: "INR",
      receipt,
      notes: {
        customer_name: sanitizeText(payload.customerName, 80),
        customer_mobile: normalizeMobile(payload.customerMobile),
        ...(payload.customerEmail?.trim()
          ? { customer_email: normalizeEmail(payload.customerEmail) }
          : {}),
      },
    });
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Unable to create Razorpay payment order.",
      statusCode: 502,
    };
  }

  const now = new Date().toISOString();
  const sessions = db.collection<PaymentSessionDoc>("payment_sessions");
  await sessions.createIndex({ razorpay_order_id: 1 }, { unique: true });

  await sessions.insertOne({
    id: crypto.randomUUID(),
    razorpay_order_id: rzpOrder.id,
    receipt,
    amount_paise: rzpOrder.amount,
    total_inr: totalInr,
    currency: rzpOrder.currency,
    status: "created",
    payload,
    order_id: null,
    order_number: null,
    razorpay_payment_id: null,
    last_error: null,
    created_at: now,
    updated_at: now,
  });

  return {
    statusCode: 201,
    keyId: razorpayConfig.keyId,
    razorpayOrderId: rzpOrder.id,
    amountPaise: rzpOrder.amount,
    currency: rzpOrder.currency,
    totalInr,
  };
}

export async function finalizeRazorpayCheckoutSession(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaidPaise?: number;
}): Promise<{
  order?: Order;
  orderNumber?: string;
  alreadyPaid?: boolean;
  error?: string;
  statusCode: number;
}> {
  const db = await getMongoDb();
  if (!db) {
    return {
      error: "Database is not configured yet.",
      statusCode: 503,
    };
  }

  const sessions = db.collection<PaymentSessionDoc>("payment_sessions");
  const now = new Date().toISOString();

  const claimed = await sessions.findOneAndUpdate(
    {
      razorpay_order_id: params.razorpayOrderId,
      status: { $in: ["created", "failed"] },
    },
    {
      $set: {
        status: "processing",
        updated_at: now,
      },
    },
    { returnDocument: "before" }
  );

  if (!claimed) {
    const existing = await sessions.findOne({
      razorpay_order_id: params.razorpayOrderId,
    });
    if (!existing) {
      return { error: "Payment session not found.", statusCode: 404 };
    }
    if (existing.status === "paid" && existing.order_number) {
      return {
        statusCode: 200,
        orderNumber: existing.order_number,
        alreadyPaid: true,
      };
    }
    if (existing.status === "processing") {
      return {
        error: "Payment verification is already in progress. Please retry shortly.",
        statusCode: 409,
      };
    }
    return {
      error: existing.last_error ?? "Unable to finalize payment session.",
      statusCode: 409,
    };
  }

  if (
    typeof params.amountPaidPaise === "number" &&
    params.amountPaidPaise < claimed.amount_paise
  ) {
    await sessions.updateOne(
      { razorpay_order_id: params.razorpayOrderId },
      {
        $set: {
          status: "failed",
          last_error: "Paid amount does not match order total.",
          razorpay_payment_id: params.razorpayPaymentId,
          updated_at: new Date().toISOString(),
        },
      }
    );
    return {
      error: "Paid amount does not match order total.",
      statusCode: 400,
    };
  }

  const created = await createGuestOrder(claimed.payload, {
    paymentMethod: "razorpay",
    paymentStatus: "paid",
    orderStatus: "Confirmed",
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: params.razorpayPaymentId,
  });

  if (!created.order) {
    await sessions.updateOne(
      { razorpay_order_id: params.razorpayOrderId },
      {
        $set: {
          status: "failed_after_payment",
          razorpay_payment_id: params.razorpayPaymentId,
          last_error: created.error ?? "Order creation failed after payment.",
          updated_at: new Date().toISOString(),
        },
      }
    );
    return {
      error:
        created.error ??
        "Payment was received, but order creation failed. Please contact support with your payment ID.",
      statusCode: created.statusCode,
    };
  }

  await sessions.updateOne(
    { razorpay_order_id: params.razorpayOrderId },
    {
      $set: {
        status: "paid",
        order_id: created.order.id,
        order_number: created.order.order_number,
        razorpay_payment_id: params.razorpayPaymentId,
        last_error: null,
        updated_at: new Date().toISOString(),
      },
    }
  );

  return {
    statusCode: 201,
    order: created.order,
    orderNumber: created.order.order_number,
  };
}

export async function markRazorpaySessionFailed(params: {
  razorpayOrderId: string;
  razorpayPaymentId?: string | null;
  reason?: string;
}): Promise<void> {
  const db = await getMongoDb();
  if (!db) return;

  await db.collection<PaymentSessionDoc>("payment_sessions").updateOne(
    {
      razorpay_order_id: params.razorpayOrderId,
      status: "created",
    },
    {
      $set: {
        status: "failed",
        razorpay_payment_id: params.razorpayPaymentId ?? null,
        last_error: params.reason ?? "Payment failed",
        updated_at: new Date().toISOString(),
      },
    }
  );
}
