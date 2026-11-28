import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { couponInputSchema } from "@/lib/security/validators";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { data, error } = await client
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ coupons: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = couponInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid coupon" },
      { status: 400 }
    );
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const c = parsed.data;
  const { data, error } = await client
    .from("coupons")
    .insert({
      code: sanitizeText(c.code, 40).toUpperCase(),
      description: sanitizeText(c.description, 300),
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_inr: c.min_order_inr,
      max_discount_inr: c.max_discount_inr ?? null,
      usage_limit: c.usage_limit ?? null,
      expires_at: c.expires_at ?? null,
      is_active: c.is_active,
    })
    .select("*")
    .single();

  if (error || !data) {
    return Response.json(
      { error: error?.message ?? "Failed to create coupon" },
      { status: 400 }
    );
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "create_coupon",
    entityType: "coupon",
    entityId: String(data.id),
    metadata: { code: data.code },
  });

  return Response.json({ coupon: data }, { status: 201 });
}
