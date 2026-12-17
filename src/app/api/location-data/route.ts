import type { NextRequest } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  findIndiaPostLocationsByPin,
  getIndiaPostDirectory,
  getIndiaPostOptions,
} from "@/lib/location/india-post-directory";

export async function GET(request: NextRequest) {
  const rateLimit = checkRateLimit(
    `location-data:${getClientIp(request)}`,
    60,
    60_000
  );
  if (!rateLimit.allowed) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const pinCode = searchParams.get("pinCode") ?? "";
  const level = searchParams.get("level");

  if (pinCode) {
    if (!/^[0-9]{6}$/.test(pinCode)) {
      return Response.json({ error: "Invalid PIN code" }, { status: 400 });
    }
    const locations = await getIndiaPostDirectory();
    return Response.json({
      locations: findIndiaPostLocationsByPin(locations, pinCode),
    });
  }

  if (
    level !== "states" &&
    level !== "districts" &&
    level !== "taluks" &&
    level !== "areas"
  ) {
    return Response.json({ error: "Invalid location lookup" }, { status: 400 });
  }

  const state = searchParams.get("state") ?? "";
  const district = searchParams.get("district") ?? "";
  const taluk = searchParams.get("taluk") ?? "";
  if (
    (level !== "states" && !state) ||
    (level === "taluks" && !district) ||
    (level === "areas" && !district)
  ) {
    return Response.json(
      { error: "Select each parent location before loading its options" },
      { status: 400 }
    );
  }

  const locations = await getIndiaPostDirectory();
  return Response.json({
    options: getIndiaPostOptions(locations, level, state, district, taluk),
  });
}
