import { createAdminClient } from "@/lib/mongodb/admin";
import { newsletterSchema } from "@/lib/security/validators";
import { normalizeEmail } from "@/lib/security/sanitize";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`newsletter:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Enter a valid email address" },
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

  const email = normalizeEmail(parsed.data.email);
  const { error } = await adminClient
    .from("newsletter_subscribers")
    .upsert({ email }, { onConflict: "email" });

  if (error) {
    return Response.json(
      { error: "Subscription failed" },
      { status: 500 }
    );
  }

  return Response.json({ subscribed: true, email }, { status: 201 });
}
