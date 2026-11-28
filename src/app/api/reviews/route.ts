import { createAdminClient } from "@/lib/mongodb/admin";
import { reviewInputSchema } from "@/lib/security/validators";
import { sanitizeText } from "@/lib/security/sanitize";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`review:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = reviewInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review data" },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return Response.json(
      { error: "Database not connected yet" },
      { status: 503 }
    );
  }

  const { data, error } = await adminClient
    .from("reviews")
    .insert({
      product_id: parsed.data.product_id,
      customer_name: sanitizeText(parsed.data.customer_name, 100),
      rating: parsed.data.rating,
      title: sanitizeText(parsed.data.title ?? "", 120),
      comment: sanitizeText(parsed.data.comment, 1500),
      is_approved: true,
    })
    .select("*")
    .single();

  if (error) {
    return Response.json(
      { error: "Could not submit review" },
      { status: 500 }
    );
  }

  return Response.json({ review: data }, { status: 201 });
}
