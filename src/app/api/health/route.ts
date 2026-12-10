import { connection } from "next/server";
import { isMongoConfigured } from "@/lib/mongodb/config";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";

export async function GET() {
  await connection();
  return Response.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    mongodbConfigured: isMongoConfigured(),
    razorpayConfigured: isRazorpayConfigured(),
  });
}
