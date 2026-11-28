import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { comboInputSchema } from "@/lib/security/validators";
import { sanitizeText, slugify } from "@/lib/security/sanitize";

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { data, error } = await client
    .from("combos")
    .select("*, combo_items(*, products(name), product_variants(weight_label))")
    .order("created_at", { ascending: false });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ combos: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = comboInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid combo data" },
      { status: 400 }
    );
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const c = parsed.data;
  const { data: combo, error } = await client
    .from("combos")
    .insert({
      name: sanitizeText(c.name, 160),
      slug: slugify(c.slug ?? c.name),
      description: sanitizeText(c.description, 2000),
      image_url: c.image_url ?? null,
      original_price_inr: c.original_price_inr,
      combo_price_inr: Math.min(c.original_price_inr, c.combo_price_inr),
      is_featured: c.is_featured,
      is_active: c.is_active,
    })
    .select("*")
    .single();

  if (error || !combo) {
    return Response.json(
      { error: error?.message ?? "Failed to create combo" },
      { status: 400 }
    );
  }

  await client.from("combo_items").insert(
    c.items.map((item) => ({
      combo_id: combo.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
    }))
  );

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "create_combo",
    entityType: "combo",
    entityId: String(combo.id),
    metadata: { name: combo.name },
  });

  return Response.json({ combo }, { status: 201 });
}
