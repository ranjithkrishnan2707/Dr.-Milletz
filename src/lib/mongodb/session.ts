import crypto from "node:crypto";

export const ADMIN_SESSION_COOKIE = "drmillets_admin_session";

export function signAdminSession(email: string): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");

  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 12 * 60 * 60 * 1000 })
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAdminSession(token: string | undefined): string | null {
  if (!token) return null;
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret) return null;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!session.email || Number(session.exp) <= Date.now()) return null;
    return String(session.email);
  } catch {
    return null;
  }
}
