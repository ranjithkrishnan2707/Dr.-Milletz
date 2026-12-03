import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, signAdminSession } from "@/lib/mongodb/session";
import { getMongoDb } from "@/lib/mongodb/client";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";
import {
  ADMIN_CREDENTIAL_ID,
  countStoredAdminCredentials,
  ensureAdminCredentialIndexes,
  getBootstrapAdminCredentials,
  getStoredAdminCredentialByEmail,
  hashAdminPassword,
  normalizeAdminEmail,
  verifyAdminPassword,
  verifyBootstrapAdminCredentials,
} from "@/lib/security/admin-credentials";
import { adminCredentialUpdateSchema } from "@/lib/security/validators";

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = adminCredentialUpdateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid credentials update" },
      { status: 400 }
    );
  }

  const db = await getMongoDb();
  if (!db) {
    return Response.json(
      { error: "Database unavailable. Try again later." },
      { status: 503 }
    );
  }

  let credential;
  let credentialCount = 0;
  try {
    credential = await getStoredAdminCredentialByEmail(db, admin.email);
    if (!credential) credentialCount = await countStoredAdminCredentials(db);
  } catch (error) {
    console.error("[auth] Unable to read admin credentials", error);
    return Response.json(
      { error: "Unable to verify admin credentials right now." },
      { status: 503 }
    );
  }

  const bootstrap =
    !credential && credentialCount === 0
      ? getBootstrapAdminCredentials()
      : null;
  if (!credential && !bootstrap) {
    return Response.json(
      { error: "Admin credentials are not configured." },
      { status: 503 }
    );
  }

  const currentPasswordValid = credential
    ? await verifyAdminPassword(
        parsed.data.currentPassword,
        credential.password_hash
      )
    : verifyBootstrapAdminCredentials(
        admin.email,
        parsed.data.currentPassword
      );
  if (!currentPasswordValid) {
    return Response.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  const email = normalizeAdminEmail(parsed.data.email);
  const passwordChanged = parsed.data.newPassword !== undefined;
  if (!passwordChanged && email === admin.email) {
    return Response.json(
      { error: "Enter a new email address or a new password." },
      { status: 400 }
    );
  }

  let passwordHash: string;
  try {
    if (parsed.data.newPassword !== undefined) {
      passwordHash = await hashAdminPassword(parsed.data.newPassword);
    } else if (credential) {
      passwordHash = credential.password_hash;
    } else if (bootstrap) {
      passwordHash = await hashAdminPassword(bootstrap.password);
    } else {
      return Response.json(
        { error: "Admin credentials are not configured." },
        { status: 503 }
      );
    }
  } catch (error) {
    console.error("[auth] Unable to hash updated admin password", error);
    return Response.json(
      { error: "Unable to update admin credentials right now." },
      { status: 503 }
    );
  }

  const sessionVersion = (credential?.session_version ?? 0) + 1;
  const updatedAt = new Date().toISOString();
  const credentialId = credential?.id ?? ADMIN_CREDENTIAL_ID;
  try {
    const collection = db.collection("admin_credentials");
    await ensureAdminCredentialIndexes(db);

    if (credential) {
      const result = await collection.updateOne(
        {
          id: credential.id,
          session_version: credential.session_version,
        },
        {
          $set: {
            email,
            password_hash: passwordHash,
            session_version: sessionVersion,
            updated_at: updatedAt,
          },
        }
      );
      if (result.matchedCount !== 1) {
        return Response.json(
          { error: "Credentials changed elsewhere. Reload and try again." },
          { status: 409 }
        );
      }
    } else {
      await collection.insertOne({
        id: credentialId,
        email,
        password_hash: passwordHash,
        session_version: sessionVersion,
        created_at: updatedAt,
        updated_at: updatedAt,
      });
    }
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    ) {
      return Response.json(
        { error: "That email is already registered." },
        { status: 409 }
      );
    }
    console.error("[auth] Unable to save admin credentials", error);
    return Response.json(
      { error: "Unable to save admin credentials right now." },
      { status: 503 }
    );
  }

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "update_admin_credentials",
    entityType: "admin_credentials",
    entityId: credentialId,
    metadata: {
      emailChanged: email !== admin.email,
      passwordChanged,
    },
  });

  const response = NextResponse.json({ ok: true, email });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    signAdminSession(email, sessionVersion),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 12 * 60 * 60,
    }
  );
  return response;
}
