import {
  finalizeRazorpayCheckoutSession,
  markRazorpaySessionFailed,
} from "@/lib/db/orders";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount_paid?: number;
      };
    };
  };
}

export async function POST(request: Request) {
  const signature = request.headers.get("x-razorpay-signature");
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json({ error: "Unable to read webhook body" }, { status: 400 });
  }

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let eventBody: RazorpayWebhookPayload;
  try {
    eventBody = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const event = eventBody.event ?? "";
  const paymentEntity = eventBody.payload?.payment?.entity;
  const orderEntity = eventBody.payload?.order?.entity;
  const razorpayOrderId = paymentEntity?.order_id ?? orderEntity?.id;
  const razorpayPaymentId = paymentEntity?.id;

  if (
    (event === "payment.captured" || event === "order.paid") &&
    razorpayOrderId &&
    razorpayPaymentId
  ) {
    const result = await finalizeRazorpayCheckoutSession({
      razorpayOrderId,
      razorpayPaymentId,
      amountPaidPaise:
        typeof paymentEntity?.amount === "number"
          ? paymentEntity.amount
          : orderEntity?.amount_paid,
    });

    if (result.error && result.statusCode >= 500) {
      return Response.json({ error: result.error }, { status: result.statusCode });
    }
  } else if (event === "payment.failed" && razorpayOrderId) {
    await markRazorpaySessionFailed({
      razorpayOrderId,
      razorpayPaymentId: razorpayPaymentId ?? null,
      reason: paymentEntity?.error_description ?? "Payment failed at Razorpay",
    });
  }

  return Response.json({ received: true });
}
