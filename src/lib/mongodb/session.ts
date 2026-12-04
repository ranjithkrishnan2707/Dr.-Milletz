import "server-only";

import crypto from "node:crypto";

export const ADMIN_SESSION_COOKIE = "drmillets_admin_session";

export interface AdminSession {
  email: string;
  credentialVersion: number;
}

export function signAdminSession(
  email: string,
  credentialVersion = 0
): string {
  const env = process.env;
  const secret = env.ADMIN_SESSION_SECRET?.trim();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");

  const payload = Buffer.from(
    JSON.stringify({
      email,
      credentialVersion,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    })
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAdminSession(
  token: string | undefined
): AdminSession | null {
  if (!token) return null;
  const env = process.env;
  const secret = env.ADMIN_SESSION_SECRET?.trim();
  if (!secret) return null;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  const providedSignature = Buffer.from(signature);
  const expectedSignature = Buffer.from(expected);
  if (
    providedSignature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(providedSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString());
    const credentialVersion = Number(session.credentialVersion ?? 0);
    const expiresAt = Number(session.exp);
    if (
      typeof session.email !== "string" ||
      !session.email ||
      !Number.isSafeInteger(expiresAt) ||
      expiresAt <= Date.now() ||
      !Number.isSafeInteger(credentialVersion) ||
      credentialVersion < 0
    ) {
      return null;
    }
    return { email: session.email, credentialVersion };
  } catch {
    return null;
  }
}
