import { GET, POST as corePost } from "@yooniqpark/clinic-core/api/auth";
import { rateLimit } from "@yooniqpark/clinic-core/lib/rate-limit";
import { adminEntryConfig, cookieValue, privateAdminResponse, verifyAdminGate } from "@/lib/admin-entry";
import { trustedClientIp } from "@/lib/chat-request-limit";
import type { NextRequest } from "next/server";

export { GET };
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (new URL(request.url).pathname.replace(/\/$/, "") === "/api/auth/callback/credentials") {
    if (!verifyAdminGate(adminEntryConfig(), cookieValue(request.headers))) return privateAdminResponse();
    const ip = trustedClientIp(request.headers, process.env.NODE_ENV === "production");
    if (!ip) return privateAdminResponse();
    // Independent route-level bucket: no double-counting Core's proxy bucket.
    const limit = rateLimit(`login-route:${ip}`, 5, 900, 900);
    if (!limit.ok) {
      const retry = String(limit.retryAfterSec);
      const destination = new URL("/admin/login", request.url);
      destination.searchParams.set("error", "too-many-attempts");
      destination.searchParams.set("retry", retry);
      destination.searchParams.set("code", retry);
      return Response.json({ url: destination.toString(), error: "too-many-attempts" }, { status: 429, headers: { "Retry-After": retry, "Cache-Control": "no-store" } });
    }
  }
  return corePost(request);
}
