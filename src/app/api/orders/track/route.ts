import { trackOrderByNumberAndMobile } from "@/lib/db/orders";
import { orderTrackSchema } from "@/lib/security/validators";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`track:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Too many tracking requests. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = orderTrackSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Enter a valid Order ID and 10-digit mobile number" },
      { status: 400 }
    );
  }

  const { order, dbConnected } = await trackOrderByNumberAndMobile(
    parsed.data.orderNumber,
    parsed.data.mobile
  );

  if (!dbConnected) {
    return Response.json(
      { error: "Database is not connected yet." },
      { status: 503 }
    );
  }

  if (!order) {
    return Response.json(
      { error: "No order matched that Order ID and mobile number." },
      { status: 404 }
    );
  }

  return Response.json({ order });
}
