import { createAdminClient } from "@/lib/mongodb/admin";
import { contactMessageSchema } from "@/lib/security/validators";
import { normalizeEmail, sanitizeText } from "@/lib/security/sanitize";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`contact:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid contact form" },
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

  const { error } = await adminClient.from("contact_messages").insert({
    name: sanitizeText(parsed.data.name, 120),
    email: normalizeEmail(parsed.data.email),
    mobile: sanitizeText(parsed.data.mobile ?? "", 20),
    subject: sanitizeText(parsed.data.subject ?? "", 160),
    message: sanitizeText(parsed.data.message, 3000),
  });

  if (error) {
    return Response.json(
      { error: "Failed to submit message" },
      { status: 500 }
    );
  }

  return Response.json({ submitted: true }, { status: 201 });
}
