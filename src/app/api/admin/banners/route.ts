import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { bannerInputSchema } from "@/lib/security/validators";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { data, error } = await client
    .from("banners")
    .select("*")
    .order("placement")
    .order("sort_order", { ascending: true });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ banners: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bannerInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid banner" },
      { status: 400 }
    );
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const b = parsed.data;
  const { data, error } = await client
    .from("banners")
    .insert({
      title: sanitizeText(b.title, 160),
      subtitle: sanitizeText(b.subtitle, 400),
      badge_text: b.badge_text ? sanitizeText(b.badge_text, 80) : null,
      cta_label: sanitizeText(b.cta_label, 60),
      cta_href: b.cta_href,
      image_url: b.image_url ?? null,
      placement: b.placement,
      sort_order: b.sort_order,
      is_active: b.is_active,
    })
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "create_banner",
    entityType: "banner",
    entityId: String(data.id),
  });

  return Response.json({ banner: data }, { status: 201 });
}
