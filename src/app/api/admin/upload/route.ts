import crypto from "node:crypto";
import { getMongoDb } from "@/lib/mongodb/client";
import { requireAdmin, recordAuditLog } from "@/lib/security/admin-auth";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

/**
 * Validates and stores uploaded product/banner images in MongoDB.
 */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return Response.json({ error: "No image file provided" }, { status: 400 });
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return Response.json(
      { error: "Only JPG, PNG, and WebP images are allowed" },
      { status: 400 }
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return Response.json(
      { error: "Image exceeds 4 MB limit" },
      { status: 400 }
    );
  }

  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
      ? "webp"
      : "jpg";
  const filePath = `uploads/${Date.now()}-${crypto
    .randomBytes(4)
    .toString("hex")}.${ext}`;

  const db = await getMongoDb();
  if (!db) return Response.json({ error: "Database unavailable" }, { status: 503 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const id = crypto.randomUUID();
  await db.collection("uploads").insertOne({
    id,
    filename: filePath,
    content_type: file.type,
    data: bytes,
    created_at: new Date().toISOString(),
  });
  const publicUrl = `/api/uploads/${id}`;

  await recordAuditLog({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "upload_image",
    entityType: "storage",
    entityId: filePath,
  });

  return Response.json({ url: publicUrl }, { status: 201 });
}
