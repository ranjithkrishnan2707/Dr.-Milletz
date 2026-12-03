import { randomUUID } from "node:crypto";
import { getMongoClient, getMongoDb } from "@/lib/mongodb/client";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import {
  ensureAdminCredentialIndexes,
  getBootstrapAdminCredentials,
  getStoredAdminCredentialByEmail,
  getStoredAdminCredentialById,
  hashAdminPassword,
  listStoredAdminCredentials,
  normalizeAdminEmail,
  verifyAdminPassword,
} from "@/lib/security/admin-credentials";
import {
  adminAccountCreateSchema,
  adminAccountDeleteSchema,
} from "@/lib/security/validators";

class AdminAccountError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const db = await getMongoDb();
  if (!db) {
    return Response.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const storedAccounts = await listStoredAdminCredentials(db);
    if (storedAccounts.length > 0) {
      return Response.json({
        accounts: storedAccounts.map(({ id, email }) => ({
          id,
          email,
          isCurrent: email === admin.email,
          isBootstrap: false,
        })),
      });
    }

    const bootstrap = getBootstrapAdminCredentials();
    return Response.json({
      accounts: bootstrap
        ? [
            {
              id: "bootstrap",
              email: bootstrap.email,
              isCurrent: bootstrap.email === admin.email,
              isBootstrap: true,
            },
          ]
        : [],
    });
  } catch (error) {
    console.error("[auth] Unable to list admin accounts", error);
    return Response.json(
      { error: "Unable to load registered admin accounts." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = adminAccountCreateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid admin account" },
      { status: 400 }
    );
  }

  const db = await getMongoDb();
  if (!db) {
    return Response.json({ error: "Database unavailable." }, { status: 503 });
  }

  let currentAccount;
  try {
    currentAccount = await getStoredAdminCredentialByEmail(db, admin.email);
  } catch (error) {
    console.error("[auth] Unable to verify admin account", error);
    return Response.json(
      { error: "Unable to verify admin credentials right now." },
      { status: 503 }
    );
  }

  if (!currentAccount) {
    return Response.json(
      { error: "Save your admin credentials before adding another account." },
      { status: 409 }
    );
  }

  if (
    !(await verifyAdminPassword(
      parsed.data.currentPassword,
      currentAccount.password_hash
    ))
  ) {
    return Response.json(
      { error: "Current password is incorrect." },
      { status: 401 }
    );
  }

  const email = normalizeAdminEmail(parsed.data.email);
  const id = randomUUID();
  const timestamp = new Date().toISOString();
  let passwordHash: string;
  try {
    passwordHash = await hashAdminPassword(parsed.data.password);
    await ensureAdminCredentialIndexes(db);
    await db.collection("admin_credentials").insertOne({
      id,
      email,
      password_hash: passwordHash,
      session_version: 0,
      created_at: timestamp,
      updated_at: timestamp,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return Response.json(
        { error: "That email is already registered." },
        { status: 409 }
      );
    }
    console.error("[auth] Unable to create admin account", error);
    return Response.json(
      { error: "Unable to create admin account right now." },
      { status: 503 }
    );
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "create_admin_account",
    entityType: "admin_credentials",
    entityId: id,
    metadata: { email },
  });

  return Response.json({ account: { id, email } }, { status: 201 });
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = adminAccountDeleteSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid delete request" },
      { status: 400 }
    );
  }

  const db = await getMongoDb();
  const client = await getMongoClient();
  if (!db || !client) {
    return Response.json({ error: "Database unavailable." }, { status: 503 });
  }

  let currentAccount;
  let targetAccount;
  try {
    currentAccount = await getStoredAdminCredentialByEmail(db, admin.email);
    targetAccount = await getStoredAdminCredentialById(db, parsed.data.id);
  } catch (error) {
    console.error("[auth] Unable to verify admin accounts", error);
    return Response.json(
      { error: "Unable to verify admin accounts right now." },
      { status: 503 }
    );
  }

  if (!currentAccount) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (
    !(await verifyAdminPassword(
      parsed.data.currentPassword,
      currentAccount.password_hash
    ))
  ) {
    return Response.json(
      { error: "Current password is incorrect." },
      { status: 401 }
    );
  }
  if (!targetAccount) {
    return Response.json({ error: "Admin account not found." }, { status: 404 });
  }
  if (targetAccount.id === currentAccount.id) {
    return Response.json(
      { error: "You cannot delete the account you are signed in with." },
      { status: 400 }
    );
  }

  const session = client.startSession();
  try {
    const metaCollection = db.collection("admin_credentials_meta");
    await metaCollection.createIndex({ id: 1 }, { unique: true });
    await metaCollection.updateOne(
      { id: "guard" },
      { $setOnInsert: { id: "guard", revision: 0 } },
      { upsert: true }
    );

    await session.withTransaction(async () => {
      await metaCollection.updateOne(
        { id: "guard" },
        { $inc: { revision: 1 } },
        { session }
      );

      const currentCount = await db
        .collection("admin_credentials")
        .countDocuments({}, { session });
      if (currentCount <= 1) {
        throw new AdminAccountError(
          409,
          "The final registered admin account cannot be deleted."
        );
      }

      const deletion = await db
        .collection("admin_credentials")
        .deleteOne({ id: targetAccount.id }, { session });
      if (deletion.deletedCount !== 1) {
        throw new AdminAccountError(
          409,
          "This admin account has already been removed."
        );
      }
    });
  } catch (error) {
    if (error instanceof AdminAccountError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[auth] Unable to delete admin account", error);
    return Response.json(
      { error: "Unable to delete admin account right now." },
      { status: 503 }
    );
  } finally {
    await session.endSession();
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "delete_admin_account",
    entityType: "admin_credentials",
    entityId: targetAccount.id,
    metadata: { email: targetAccount.email },
  });

  return Response.json({ ok: true, id: targetAccount.id });
}
