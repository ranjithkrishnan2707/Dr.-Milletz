import { connection } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";

const patchReviewSchema = z.object({
  id: z.string().uuid(),
  is_approved: z.boolean().optional(),
  is_featured_testimonial: z.boolean().optional(),
});

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { data, error } = await client
    .from("reviews")
    .select("*, products(name)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ reviews: data ?? [] });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = patchReviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid review update" }, { status: 400 });
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const updates: Record<string, boolean> = {};
  if (typeof parsed.data.is_approved === "boolean") {
    updates.is_approved = parsed.data.is_approved;
  }
  if (typeof parsed.data.is_featured_testimonial === "boolean") {
    updates.is_featured_testimonial = parsed.data.is_featured_testimonial;
  }

  const { data, error } = await client
    .from("reviews")
    .update(updates)
    .eq("id", parsed.data.id)
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "moderate_review",
    entityType: "review",
    entityId: parsed.data.id,
    metadata: updates,
  });

  return Response.json({ review: data });
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return Response.json({ error: "Missing review id" }, { status: 400 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { error } = await client.from("reviews").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "delete_review",
    entityType: "review",
    entityId: id,
  });

  return Response.json({ deleted: true });
}
