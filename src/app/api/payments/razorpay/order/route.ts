import { createRazorpayCheckoutSession } from "@/lib/db/orders";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { checkoutOrderSchema } from "@/lib/security/validators";
import {
  findIndiaPostLocationsByPin,
  getIndiaPostDirectory,
} from "@/lib/location/india-post-directory";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`razorpay-order:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Too many payment initiation attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = checkoutOrderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: parsed.error.issues[0]?.message ?? "Validation failed",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  if (parsed.data.country.toLowerCase() === "india") {
    const normalize = (value: string) =>
      value.toLowerCase().replace(/[^a-z0-9]/g, "");
    const pinMatches = findIndiaPostLocationsByPin(
      await getIndiaPostDirectory(),
      parsed.data.pinCode
    );
    const addressMatches = pinMatches.some(
      (location) =>
        normalize(location.state) === normalize(parsed.data.state) &&
        normalize(location.district) === normalize(parsed.data.district) &&
        normalize(location.area) ===
          normalize(parsed.data.area || parsed.data.city) &&
        (!location.taluk ||
          normalize(location.taluk) === normalize(parsed.data.taluk))
    );
    if (!addressMatches) {
      return Response.json(
        {
          error:
            "The PIN code does not match the selected India Post state, district, Taluk, and area.",
        },
        { status: 400 }
      );
    }
  }

  const session = await createRazorpayCheckoutSession(parsed.data);
  if (session.error || !session.razorpayOrderId || !session.keyId) {
    return Response.json(
      { error: session.error ?? "Unable to start Razorpay payment" },
      { status: session.statusCode }
    );
  }

  return Response.json(
    {
      keyId: session.keyId,
      razorpayOrderId: session.razorpayOrderId,
      amountPaise: session.amountPaise,
      currency: session.currency,
      totalInr: session.totalInr,
    },
    { status: 201 }
  );
}
