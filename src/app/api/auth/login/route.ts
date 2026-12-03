import { NextResponse } from "next/server";
import { signAdminSession, ADMIN_SESSION_COOKIE } from "@/lib/mongodb/session";
import { isMongoConfigured } from "@/lib/mongodb/config";
import {
  getMongoConnectionError,
  getMongoDb,
} from "@/lib/mongodb/client";
import { signInSchema } from "@/lib/security/validators";
import {
  countStoredAdminCredentials,
  getBootstrapAdminCredentials,
  getStoredAdminCredentialByEmail,
  verifyAdminPassword,
  verifyBootstrapAdminCredentials,
} from "@/lib/security/admin-credentials";

export async function POST(request: Request) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "MongoDB is not configured" }, { status: 503 });
  }

  const db = await getMongoDb();
  if (!db) {
    return NextResponse.json(
      { error: getMongoConnectionError() ?? "Could not connect to MongoDB" },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = signInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;
  let credential;
  let credentialCount = 0;
  try {
    credential = await getStoredAdminCredentialByEmail(db, email);
    if (!credential) credentialCount = await countStoredAdminCredentials(db);
  } catch (error) {
    console.error("[auth] Unable to read admin credentials", error);
    return NextResponse.json(
      { error: "Unable to verify admin credentials right now." },
      { status: 503 }
    );
  }

  const bootstrap = credentialCount === 0 ? getBootstrapAdminCredentials() : null;
  if (!credential && !bootstrap && credentialCount === 0) {
    return NextResponse.json(
      { error: "Initial admin credentials are not configured." },
      { status: 503 }
    );
  }

  const authenticated = credential
    ? await verifyAdminPassword(password, credential.password_hash)
    : verifyBootstrapAdminCredentials(email, password);

  if (!authenticated) {
    return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
  }

  const sessionEmail = credential?.email ?? bootstrap?.email;
  if (!sessionEmail) {
    return NextResponse.json(
      { error: "Admin credentials are not configured." },
      { status: 503 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    signAdminSession(sessionEmail, credential?.session_version ?? 0),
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
