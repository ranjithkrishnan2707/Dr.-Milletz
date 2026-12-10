import "server-only";

import crypto from "node:crypto";

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string | null;
}

export interface RazorpayOrderResponse {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string | null;
  status: string;
  created_at: number;
}

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !value ||
    lower.includes("<") ||
    lower.includes("your_") ||
    lower.includes("placeholder") ||
    lower.includes("replace_me")
  );
}

/**
 * Reads Razorpay credentials from environment variables.
 * Returns null if RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is missing or placeholder.
 */
export function getRazorpayConfig(): RazorpayConfig | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "";

  if (isPlaceholderValue(keyId) || isPlaceholderValue(keySecret)) {
    return null;
  }

  return {
    keyId,
    keySecret,
    webhookSecret: isPlaceholderValue(webhookSecret) ? null : webhookSecret,
  };
}

export function isRazorpayConfigured(): boolean {
  return getRazorpayConfig() !== null;
}

function buildBasicAuthHeader(config: RazorpayConfig): string {
  return `Basic ${Buffer.from(`${config.keyId}:${config.keySecret}`).toString("base64")}`;
}

/**
 * Creates a Razorpay Order using the Razorpay REST API.
 */
export async function createRazorpayOrder(params: {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResponse> {
  const config = getRazorpayConfig();
  if (!config) {
    throw new Error("Razorpay payment gateway is not configured.");
  }

  if (!Number.isInteger(params.amountPaise) || params.amountPaise < 100) {
    throw new Error("Minimum online payment amount is ₹1.00.");
  }

  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: buildBasicAuthHeader(config),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: params.currency ?? "INR",
      receipt: params.receipt.slice(0, 40),
      notes: params.notes ?? {},
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | RazorpayOrderResponse
    | { error?: { description?: string; reason?: string } }
    | null;

  if (!response.ok || !payload || !("id" in payload)) {
    const errorDescription =
      payload && "error" in payload ? payload.error?.description : undefined;
    throw new Error(
      errorDescription ?? "Failed to initiate Razorpay payment order."
    );
  }

  return payload;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

/**
 * Verifies Razorpay Checkout payment signature using HMAC-SHA256.
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const config = getRazorpayConfig();
  if (!config) return false;

  const expectedSignature = crypto
    .createHmac("sha256", config.keySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  return timingSafeHexEqual(expectedSignature, params.razorpaySignature.trim());
}

/**
 * Verifies Razorpay Webhook x-razorpay-signature header against raw request body.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const config = getRazorpayConfig();
  if (!config?.webhookSecret || !signature) return false;

  const expectedSignature = crypto
    .createHmac("sha256", config.webhookSecret)
    .update(rawBody)
    .digest("hex");

  return timingSafeHexEqual(expectedSignature, signature.trim());
}
