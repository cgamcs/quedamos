import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Cheap redirect only: checks that a session cookie exists. Real validation
// happens in every page and Server Action (requireUser), as Better Auth recommends.
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/entrar", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/grupos/:path*", "/planes/:path*", "/calendario/:path*", "/buzon/:path*", "/ajustes/:path*"],
};
