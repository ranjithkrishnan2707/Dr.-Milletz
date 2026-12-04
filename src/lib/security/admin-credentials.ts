import "server-only";

import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Db, Document } from "mongodb";

export const ADMIN_CREDENTIAL_ID = "primary";

export interface StoredAdminCredential {
  id: string;
  email: string;
  password_hash: string;
  session_version: number;
}

function parseCredential(row: Document | null): StoredAdminCredential | null {
  if (!row) return null;

  const { id, email, password_hash: passwordHash } = row;
  const sessionVersion = row.session_version ?? 0;
  if (
    typeof id !== "string" ||
    typeof email !== "string" ||
    typeof passwordHash !== "string" ||
    !Number.isSafeInteger(sessionVersion) ||
    Number(sessionVersion) < 0
  ) {
    throw new Error("Stored admin credentials are invalid");
  }

  return {
    id,
    email: normalizeAdminEmail(email),
    password_hash: passwordHash,
    session_version: Number(sessionVersion),
  };
}

export function normalizeAdminEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getBootstrapAdminCredentials() {
  const env = process.env;
  const email = env.TEMP_ADMIN_EMAIL?.trim();
  const password = env.TEMP_ADMIN_PASSWORD?.trim();
  if (!email || !password) return null;
  return { email: normalizeAdminEmail(email), password };
}

export async function getStoredAdminCredentialByEmail(
  db: Db,
  email: string
): Promise<StoredAdminCredential | null> {
  return parseCredential(
    await db
      .collection("admin_credentials")
      .findOne({ email: normalizeAdminEmail(email) })
  );
}

export async function getStoredAdminCredentialById(
  db: Db,
  id: string
): Promise<StoredAdminCredential | null> {
  return parseCredential(
    await db.collection("admin_credentials").findOne({ id })
  );
}

export async function listStoredAdminCredentials(
  db: Db
): Promise<StoredAdminCredential[]> {
  const rows = await db
    .collection("admin_credentials")
    .find({})
    .sort({ email: 1 })
    .toArray();
  return rows.map((row) => {
    const credential = parseCredential(row);
    if (!credential) throw new Error("Stored admin credentials are invalid");
    return credential;
  });
}

export async function countStoredAdminCredentials(db: Db): Promise<number> {
  return db.collection("admin_credentials").countDocuments({});
}

export async function ensureAdminCredentialIndexes(db: Db): Promise<void> {
  const collection = db.collection("admin_credentials");
  await collection.createIndex({ id: 1 }, { unique: true });
  await collection.createIndex({ email: 1 }, { unique: true });
}

function derivePasswordHash(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashAdminPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derivePasswordHash(password, salt);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyAdminPassword(
  password: string,
  encodedHash: string
): Promise<boolean> {
  const [algorithm, saltHex, hashHex, extra] = encodedHash.split("$");
  if (
    algorithm !== "scrypt" ||
    !saltHex ||
    !hashHex ||
    extra !== undefined ||
    !/^[a-f0-9]{32}$/i.test(saltHex) ||
    !/^[a-f0-9]{128}$/i.test(hashHex)
  ) {
    return false;
  }

  const expected = Buffer.from(hashHex, "hex");
  const actual = await derivePasswordHash(password, Buffer.from(saltHex, "hex"));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function verifyBootstrapAdminCredentials(
  email: string,
  password: string
): boolean {
  const bootstrap = getBootstrapAdminCredentials();
  if (!bootstrap || normalizeAdminEmail(email) !== bootstrap.email) return false;

  const expected = createHash("sha256").update(bootstrap.password).digest();
  const actual = createHash("sha256").update(password).digest();
  return timingSafeEqual(actual, expected);
}

