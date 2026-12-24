import { NextResponse } from "next/server";
import { auth } from "./lib/auth";
import { isSameOriginRequest } from "./lib/request-origin";

const publicPrefixes = ["/login", "/forgot-password", "/reset-password", "/self-register", "/api/auth", "/api/public/event-registration", "/api/cron"];
function routeMatches(prefix: string, pathname: string): boolean { return pathname === prefix || pathname.startsWith(`${prefix}/`); }

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const publicRoute = publicPrefixes.some((prefix) => routeMatches(prefix, pathname));
  const mutation = req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS";
  const customReset = routeMatches("/api/auth/reset-password", pathname); // public access; not NextAuth's own CSRF route
  const nextAuthRoute = routeMatches("/api/auth", pathname) && !customReset;
  const cronRoute = routeMatches("/api/cron", pathname);
  const originCheckExempt = nextAuthRoute || cronRoute; // NextAuth CSRF / secret-protected CRON handle authentication separately
  if (mutation && pathname.startsWith("/api/") && !originCheckExempt && !isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }

  if (publicRoute) return NextResponse.next();

  if (!req.auth?.user?.id) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
