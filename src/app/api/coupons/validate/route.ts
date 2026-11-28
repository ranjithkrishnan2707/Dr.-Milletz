import { z } from "zod";
import { createAdminClient } from "@/lib/mongodb/admin";
import { computeCouponDiscount } from "@/lib/db/orders";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import type { Coupon } from "@/types/ecommerce";

const validateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotalInr: z.number().min(0),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`coupon:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Too many attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = validateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid coupon request" }, { status: 400 });
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return Response.json(
      { error: "Database not configured yet" },
      { status: 503 }
    );
  }

  const { data: coupon } = await adminClient
    .from("coupons")
    .select("*")
    .ilike("code", parsed.data.code.toUpperCase())
    .maybeSingle();

  if (!coupon) {
    return Response.json({ error: "Coupon code not found" }, { status: 404 });
  }

  const result = computeCouponDiscount(
    coupon as Coupon,
    parsed.data.subtotalInr
  );

  if (!result.valid) {
    return Response.json({ error: result.reason }, { status: 400 });
  }

  return Response.json({
    valid: true,
    code: coupon.code,
    description: coupon.description,
    discountInr: result.discountInr,
  });
}
