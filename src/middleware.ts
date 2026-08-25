import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/domain/cookies";

/**
 * Fast-path guard for the admin area: bounce anyone without a session cookie
 * straight to the login screen instead of rendering a dashboard shell first.
 *
 * This is a convenience layer, NOT the security boundary. The cookie's HMAC
 * signature is verified server-side in `src/app/admin/layout.tsx` and again in
 * every `/api/admin/*` handler, so a forged or expired cookie gets no further
 * than that check.
 */
export function middleware(request: NextRequest) {
  const hasCookie = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (hasCookie) return NextResponse.next();

  const loginUrl = new URL("/admin/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Everything under /admin except the login page itself.
  matcher: ["/admin/((?!login).*)", "/admin"],
};
