import { NextResponse } from "next/server";
import { signAdminSession, ADMIN_SESSION_COOKIE } from "@/lib/mongodb/session";
import { isMongoConfigured } from "@/lib/mongodb/config";
import {
  getMongoConnectionError,
  getMongoDb,
} from "@/lib/mongodb/client";

export async function POST(request: Request) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "MongoDB is not configured" }, { status: 503 });
  }

  if (!(await getMongoDb())) {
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

  const { email, password } = body as { email?: string; password?: string };
  const expectedEmail = process.env.TEMP_ADMIN_EMAIL?.trim();
  const expectedPassword = process.env.TEMP_ADMIN_PASSWORD?.trim();

  if (!email || !password || email.trim() !== expectedEmail || password !== expectedPassword) {
    return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, signAdminSession(email.trim()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
  return response;
}
