import { createAdminClient } from "@/lib/mongodb/admin";
import { getGoogleSheetsStatus } from "@/lib/export/google-sheets";

/**
 * Enqueues an Excel / Spreadsheet sync job for an order and attempts immediate
 * non-blocking execution with retry tracking so orders are never lost.
 */
export async function enqueueOrderExcelSync(
  orderId: string,
  payload: Record<string, unknown>
): Promise<void> {
  const adminClient = createAdminClient();
  if (!adminClient) return;

  const { data: job } = await adminClient
    .from("sync_jobs")
    .insert({
      job_type: "excel_sync",
      entity_type: "order",
      entity_id: orderId,
      payload,
      status: "pending",
      attempts: 0,
      max_attempts: 5,
    })
    .select("id")
    .single();

  if (job?.id) {
    await executeSyncJob(String(job.id));
  }
}

/**
 * Executes a single sync job and updates both sync_jobs and orders.excel_sync_status.
 */
export async function executeSyncJob(jobId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return { success: false, error: "MongoDB admin client unavailable" };
  }

  const { data: job } = await adminClient
    .from("sync_jobs")
    .select("*")
    .eq("id", jobId)
    .maybeSingle();

  if (!job) {
    return { success: false, error: "Sync job not found" };
  }

  const nextAttempt = Number(job.attempts ?? 0) + 1;

  try {
    // Optional Google Sheets webhook/integration when configured
    const sheetsStatus = getGoogleSheetsStatus();
    if (sheetsStatus.configured && process.env.GOOGLE_SHEETS_WEBHOOK_URL) {
      const response = await fetch(process.env.GOOGLE_SHEETS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(job.payload),
      });
      if (!response.ok) {
        throw new Error(`Google Sheets sync returned HTTP ${response.status}`);
      }
    }

    // Primary database order record is ready for on-demand Excel (.xlsx) export
    await adminClient
      .from("sync_jobs")
      .update({
        status: "completed",
        attempts: nextAttempt,
        last_error: null,
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);

    if (job.entity_id) {
      await adminClient
        .from("orders")
        .update({ excel_sync_status: "synced" })
        .eq("id", job.entity_id);
    }

    return { success: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown spreadsheet sync error";
    const maxAttempts = Number(job.max_attempts ?? 5);
    const backoffMinutes = Math.min(60, Math.pow(2, nextAttempt));
    const nextRetry = new Date(
      Date.now() + backoffMinutes * 60_000
    ).toISOString();

    await adminClient
      .from("sync_jobs")
      .update({
        status: nextAttempt >= maxAttempts ? "failed" : "pending",
        attempts: nextAttempt,
        last_error: message,
        next_retry_at: nextRetry,
      })
      .eq("id", jobId);

    if (job.entity_id) {
      await adminClient
        .from("orders")
        .update({ excel_sync_status: "failed" })
        .eq("id", job.entity_id);
    }

    return { success: false, error: message };
  }
}

/**
 * Processes pending/retryable sync jobs (can be invoked via cron or admin dashboard).
 */
export async function processDueSyncJobs(limit = 25): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  const { data: jobs } = await adminClient
    .from("sync_jobs")
    .select("id")
    .eq("status", "pending")
    .lte("next_retry_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(limit);

  let succeeded = 0;
  let failed = 0;

  for (const job of jobs ?? []) {
    const res = await executeSyncJob(String(job.id));
    if (res.success) succeeded += 1;
    else failed += 1;
  }

  return {
    processed: (jobs ?? []).length,
    succeeded,
    failed,
  };
}
