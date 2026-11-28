import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/mongodb/admin";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSession,
} from "@/lib/mongodb/session";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
}

/**
 * Verifies the current request has a valid local MongoDB admin session.
 */
export async function requireAdmin(): Promise<AuthenticatedAdmin | null> {
  const cookieStore = await cookies();
  const email = verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
  if (!email) return null;
  const adminClient = createAdminClient();
  if (!adminClient) return null;
  return { id: "local-admin", email };
}

/**
 * Persists an audit trail entry for admin actions without interrupting main flows on failure.
 */
export async function recordAuditLog(params: {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const adminClient = createAdminClient();
    if (!adminClient) return;

    await adminClient.from("audit_logs").insert({
      actor_id: params.actorId ?? null,
      actor_email: params.actorEmail ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Audit logging must not crash caller
  }
}
