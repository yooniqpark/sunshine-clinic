import { NextResponse, NextRequest, type NextFetchEvent } from "next/server";
import coreProxy from "@yooniqpark/clinic-core/proxy";
import { auth } from "@yooniqpark/clinic-core/auth";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { ADMIN_GATE_COOKIE, ADMIN_SESSION_GATE_SECONDS, adminEntryConfig, adminGateOptions, cookieValue, issueAdminGate, privateAdminResponse, verifyAdminGate } from "@/lib/admin-entry";
import { trustedClientIp } from "@/lib/chat-request-limit";

const protectedAdmin = auth(async (req, event: NextFetchEvent) => {
  void event;
  const config = adminEntryConfig();
  const user = req.auth?.user as { role?: string } | undefined;
  const authorized = user?.role === "ADMIN";
  const validGate = verifyAdminGate(config, cookieValue(req.headers));
  if (config.mode === "locked" || (!validGate && !authorized)) return privateAdminResponse();
  const pathname = req.nextUrl.pathname;
  if (pathname !== "/admin/login" && !authorized) {
    if (pathname.startsWith("/api/")) return privateAdminResponse(401);
    const login = new URL("/admin/login", req.url);
    login.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return NextResponse.redirect(login, 303);
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (authorized && config.mode === "enabled") {
    response.cookies.set(ADMIN_GATE_COOKIE, issueAdminGate(config, Date.now(), ADMIN_SESSION_GATE_SECONDS), adminGateOptions(config, ADMIN_SESSION_GATE_SECONDS));
  }
  return response;
});

const koreanJournal = createIntlMiddleware({
  locales: ["ko"],
  defaultLocale: "ko",
  localePrefix: routing.localePrefix,
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
});

export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  const pathname = req.nextUrl.pathname;
  const entry = adminEntryConfig();
  if (entry.mode === "enabled" && pathname === entry.path) {
    if (req.method !== "GET") return privateAdminResponse();
    const response = NextResponse.redirect(new URL("/admin/login", req.url), 303);
    response.cookies.set(ADMIN_GATE_COOKIE, issueAdminGate(entry), adminGateOptions(entry));
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/api/admin" || pathname.startsWith("/api/admin/")) {
    return protectedAdmin(req, event);
  }
  if (req.method === "POST" && pathname === "/api/auth/callback/credentials") {
    if (!verifyAdminGate(entry, cookieValue(req.headers))) return privateAdminResponse();
    const ip = trustedClientIp(req.headers, process.env.NODE_ENV === "production");
    if (!ip) return privateAdminResponse();
    // Core reads the first XFF value. Replace it with nginx's validated,
    // overwritten X-Real-IP, never an attacker-supplied forwarding chain.
    const headers = new Headers(req.headers);
    headers.set("x-forwarded-for", ip);
    req = new NextRequest(req, { headers });
  }
  const journalAlias = pathname.match(/^\/(?:ko|en|ja|zh)(\/journal(?:\/.*)?)$/);
  if (journalAlias) {
    const target = req.nextUrl.clone();
    target.pathname = journalAlias[1];
    return NextResponse.redirect(target, 308);
  }
  if (pathname === "/journal" || pathname.startsWith("/journal/")) {
    return koreanJournal(req);
  }

  const response = await coreProxy(req);

  // Auth.js requests a JSON redirect envelope for client-side signIn().
  // Keep Core's rate limit, but do not redirect this POST to an HTML page.
  if (
    req.method === "POST" &&
    req.nextUrl.pathname === "/api/auth/callback/credentials" &&
    req.headers.get("x-auth-return-redirect") === "1"
  ) {
    const location = response?.headers.get("location");
    if (location) {
      const target = new URL(location, req.url);
      if (
        target.pathname === "/admin/login" &&
        target.searchParams.get("error") === "too-many-attempts"
      ) {
        const seconds = Number(target.searchParams.get("retry"));
        const retryAfter = Number.isFinite(seconds) && seconds > 0
          ? Math.ceil(seconds)
          : 900;
        // signIn() exposes the code query parameter alongside the error.
        target.searchParams.set("code", String(retryAfter));
        return NextResponse.json(
          { url: target.toString() },
          {
            status: 429,
            headers: {
              "Retry-After": String(retryAfter),
              "Cache-Control": "no-store",
            },
          }
        );
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    // skip _next, public assets, fav-/asset files
    "/((?!_next|.*\\..*).*)",
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/auth/callback/credentials",
  ],
};
