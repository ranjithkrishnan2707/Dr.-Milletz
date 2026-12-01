import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { categoryCreateInputSchema } from "@/lib/security/validators";
import { sanitizeText, slugify } from "@/lib/security/sanitize";

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { data, error } = await client
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ categories: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = categoryCreateInputSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid category" },
      { status: 400 }
    );
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const c = parsed.data;
  const { data, error } = await client
    .from("categories")
    .insert({
      name: sanitizeText(c.name, 100),
      slug: slugify(c.slug ?? c.name),
      description: sanitizeText(c.description ?? "", 400),
      image_url: c.image_url,
      sort_order: c.sort_order,
      is_active: c.is_active,
    })
    .select("*")
    .single();

  if (error || !data) {
    return Response.json(
      { error: error?.message ?? "Failed to create category" },
      { status: 400 }
    );
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "create_category",
    entityType: "category",
    entityId: String(data.id),
    metadata: { name: data.name },
  });

  return Response.json({ category: data }, { status: 201 });
}
