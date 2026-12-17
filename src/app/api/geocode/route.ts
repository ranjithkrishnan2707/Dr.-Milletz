import type { NextRequest } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

/**
 * Reverse-geocodes browser coordinates into structured Indian address fields
 * using OpenStreetMap Nominatim (or optional Google Maps Geocoding API key).
 */
export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`geocode:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return Response.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  try {
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&addressdetails=1`;

    const res = await fetch(nominatimUrl, {
      headers: {
        "User-Agent": "DrMilletzEcommerce/1.0 (contact@drmilletz.com)",
        "Accept-Language": "en",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return Response.json(
        { error: "Unable to resolve address from coordinates" },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string>;
    };
    const addr = data.address ?? {};

    return Response.json({
      addressLine: data.display_name ?? "",
      houseFlat: addr.house_number ?? "",
      street: addr.road ?? addr.pedestrian ?? "",
      area: addr.suburb ?? addr.neighbourhood ?? addr.village ?? addr.town ?? "",
      city: addr.city ?? addr.town ?? addr.village ?? addr.municipality ?? "",
      district: addr.state_district ?? addr.county ?? "",
      state: addr.state ?? "",
      pinCode: addr.postcode ?? "",
      country: addr.country ?? "",
    });
  } catch {
    return Response.json(
      { error: "Geocoding request failed" },
      { status: 502 }
    );
  }
}
