import { connection } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/mongodb/admin";
import { getSiteSettings } from "@/lib/db/catalog";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { sanitizeText } from "@/lib/security/sanitize";

const settingsUpdateSchema = z.object({
  brand_name: z.string().trim().min(2).max(100),
  tagline: z.string().trim().min(2).max(140),
  announcement_text: z.string().trim().max(300),
  announcement_active: z.boolean(),
  free_shipping_threshold_inr: z.number().min(0),
  flat_shipping_fee_inr: z.number().min(0),
  contact_email: z.string().trim().email().max(160),
  contact_phone: z.string().trim().max(30),
  whatsapp_number: z.string().trim().max(30),
  business_address: z.string().trim().max(300),
  instagram_url: z.string().trim().max(300).optional().default(""),
  youtube_url: z.string().trim().max(300).optional().default(""),
  facebook_url: z.string().trim().max(300).optional().default(""),
  why_choose_us: z
    .array(z.object({ title: z.string().trim(), description: z.string().trim() }))
    .optional(),
  ingredients_quality: z
    .array(z.object({ title: z.string().trim(), detail: z.string().trim() }))
    .optional(),
  about_brand: z
    .object({
      headline: z.string().trim().optional(),
      story: z.string().trim().optional(),
      promise: z.string().trim().optional(),
      image_url: z
        .string()
        .trim()
        .max(500)
        .refine(
          (value) =>
            /^\/(?:images\/(?!.*\.\.)[A-Za-z0-9_./-]+|api\/uploads\/[0-9a-f-]{36})$/i.test(
              value
            ),
          "About image must use a site image or admin upload."
        )
        .optional(),
    })
    .optional(),
});

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { settings } = await getSiteSettings();
  return Response.json({ settings });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = settingsUpdateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid site settings" },
      { status: 400 }
    );
  }

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const s = parsed.data;
  const { data, error } = await client
    .from("site_settings")
    .upsert({
      id: "default",
      brand_name: sanitizeText(s.brand_name, 100),
      tagline: sanitizeText(s.tagline, 140),
      announcement_text: sanitizeText(s.announcement_text, 300),
      announcement_active: s.announcement_active,
      free_shipping_threshold_inr: s.free_shipping_threshold_inr,
      flat_shipping_fee_inr: s.flat_shipping_fee_inr,
      contact_email: s.contact_email,
      contact_phone: sanitizeText(s.contact_phone, 30),
      whatsapp_number: sanitizeText(s.whatsapp_number, 30),
      business_address: sanitizeText(s.business_address, 300),
      instagram_url: s.instagram_url,
      youtube_url: s.youtube_url,
      facebook_url: s.facebook_url,
      ...(s.why_choose_us ? { why_choose_us: s.why_choose_us } : {}),
      ...(s.ingredients_quality
        ? { ingredients_quality: s.ingredients_quality }
        : {}),
      ...(s.about_brand ? { about_brand: s.about_brand } : {}),
      updated_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "update_site_settings",
    entityType: "site_settings",
    entityId: "default",
  });

  return Response.json({ settings: data });
}
