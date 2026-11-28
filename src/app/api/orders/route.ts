import { createGuestOrder } from "@/lib/db/orders";
import { checkoutOrderSchema } from "@/lib/security/validators";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`order:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Too many checkout requests. Please wait a minute." },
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

  const result = await createGuestOrder(parsed.data);
  if (result.error || !result.order) {
    return Response.json(
      { error: result.error ?? "Unable to place order" },
      { status: result.statusCode }
    );
  }

  return Response.json(
    {
      orderNumber: result.order.order_number,
      order: result.order,
    },
    { status: 201 }
  );
}
