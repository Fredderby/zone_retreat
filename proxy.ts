import { NextResponse } from "next/server";
import { auth } from "./lib/auth";
import { isSameOriginRequest } from "./lib/request-origin";

const publicPrefixes = ["/login", "/forgot-password", "/reset-password", "/api/auth", "/api/cron"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  if (publicPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }

  const mutation = req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS";
  if (mutation && pathname.startsWith("/api/") && !isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }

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
