import { getMongoDb } from "@/lib/mongodb/client";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await getMongoDb();
  if (!db) return new Response("Database unavailable", { status: 503 });
  const upload = await db.collection("uploads").findOne({ id });
  if (!upload) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(upload.data.buffer, upload.data.byteOffset, upload.data.byteLength), {
    headers: {
      "Content-Type": String(upload.content_type),
      "Cache-Control": "public, max-age=86400",
    },
  });
}
