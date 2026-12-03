import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminSession } from "@/lib/mongodb/session";

/**
 * Next.js 16 proxy for protecting /admin with MongoDB admin sessions.
 */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  const session = verifyAdminSession(
    request.cookies.get("drmillets_admin_session")?.value
  );

  if (request.nextUrl.pathname.startsWith("/admin") && !session) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
