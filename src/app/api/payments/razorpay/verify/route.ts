import { finalizeRazorpayCheckoutSession } from "@/lib/db/orders";
import { verifyRazorpayPaymentSignature } from "@/lib/payments/razorpay";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { razorpayVerifySchema } from "@/lib/security/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`razorpay-verify:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Too many verification requests. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = razorpayVerifySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payment response" },
      { status: 400 }
    );
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    parsed.data;

  const signatureValid = verifyRazorpayPaymentSignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });

  if (!signatureValid) {
    return Response.json(
      { error: "Payment signature verification failed." },
      { status: 400 }
    );
  }

  const result = await finalizeRazorpayCheckoutSession({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });

  if (result.error || !result.orderNumber) {
    return Response.json(
      { error: result.error ?? "Unable to confirm order after payment" },
      { status: result.statusCode }
    );
  }

  return Response.json(
    {
      ok: true,
      orderNumber: result.orderNumber,
      alreadyPaid: Boolean(result.alreadyPaid),
      order: result.order ?? null,
    },
    { status: result.alreadyPaid ? 200 : 201 }
  );
}
