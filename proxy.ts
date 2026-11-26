import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decrypt } from "@/lib/auth/jwt";

// proxy.ts (called middleware.ts before Next 16) runs before every matched request.
//
// This is an OPTIMISTIC check only: it reads the cookie and redirects early so
// logged-out users don't even start rendering /w/*. It is NOT the security
// boundary. The real checks live in the Data Access Layer (lib/dal), which every
// page and Server Action goes through. Interviewers like asking why: the proxy
// can be misconfigured or bypassed (matcher gaps, CVE-2025-29927), and Server
// Actions are POSTs to the page URL, so you must authorize where the data is read.

const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await decrypt(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/w/") && !session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (AUTH_PAGES.includes(pathname) && session) {
    return NextResponse.redirect(new URL("/w", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/w/:path*", "/login", "/signup"],
};
