import { connection } from "next/server";
import { createAdminClient } from "@/lib/mongodb/admin";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import { processDueSyncJobs } from "@/lib/export/sync-queue";

export async function GET() {
  await connection();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = createAdminClient();
  if (!client) return Response.json({ error: "Database unavailable" }, { status: 503 });

  const { data, error } = await client
    .from("sync_jobs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ jobs: data ?? [] });
}

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const result = await processDueSyncJobs(50);

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "retry_sync_jobs",
    entityType: "sync_jobs",
    metadata: result,
  });

  return Response.json(result);
}
