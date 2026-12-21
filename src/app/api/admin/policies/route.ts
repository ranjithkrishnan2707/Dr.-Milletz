import { z } from "zod";
import { createAdminClient } from "@/lib/mongodb/admin";
import { getSiteSettings } from "@/lib/db/catalog";
import { POLICY_SLUGS } from "@/lib/policies";
import type { PolicyDocuments } from "@/types/ecommerce";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { sanitizeText } from "@/lib/security/sanitize";

const policyDocumentSchema = z.object({
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(300),
  sections: z
    .array(
      z.object({
        heading: z.string().trim().min(1).max(120),
        body: z.string().trim().min(1).max(5000),
      })
    )
    .max(30),
});

const policyDocumentsSchema = z.object({
  shipping: policyDocumentSchema,
  privacy: policyDocumentSchema,
  terms: policyDocumentSchema,
  cancellation: policyDocumentSchema,
  refund: policyDocumentSchema,
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { settings } = await getSiteSettings();
  return Response.json({ policy_documents: settings.policy_documents });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = policyDocumentsSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid policy content" },
      { status: 400 }
    );
  }

  const client = createAdminClient();
  if (!client) {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }

  const policyDocuments = Object.fromEntries(
    POLICY_SLUGS.map((slug) => {
      const document = parsed.data[slug];
      return [
        slug,
        {
          title: sanitizeText(document.title, 120),
          subtitle: sanitizeText(document.subtitle, 300),
          sections: document.sections.map((section) => ({
            heading: sanitizeText(section.heading, 120),
            body: sanitizeText(section.body, 5000),
          })),
        },
      ];
    })
  ) as PolicyDocuments;

  const { error } = await client.from("site_settings").upsert({
    id: "default",
    policy_documents: policyDocuments,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "update_store_policies",
    entityType: "site_settings",
    entityId: "default",
  });

  return Response.json({ policy_documents: policyDocuments });
}
