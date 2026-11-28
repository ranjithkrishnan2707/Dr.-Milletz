import { connection } from "next/server";
import { isMongoConfigured } from "@/lib/mongodb/config";

export async function GET() {
  await connection();
  return Response.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    mongodbConfigured: isMongoConfigured(),
  });
}
