// Server-side entry capability; this supplements, never replaces, Auth.js login.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const ADMIN_GATE_COOKIE = "sunshine-admin-entry";
export const ADMIN_PRELOGIN_SECONDS = 15 * 60;
export const ADMIN_SESSION_GATE_SECONDS = 8 * 60 * 60;
export type AdminEntryConfig = { mode: "disabled" | "locked" } | { mode: "enabled"; path: string; secret: string; secure: boolean };
type EnabledConfig = Extract<AdminEntryConfig, { mode: "enabled" }>;

export function adminEntryConfig(env: Record<string, string | undefined> = process.env): AdminEntryConfig {
  const production = env.NODE_ENV === "production";
  const path = env.ADMIN_ENTRY_PATH;
  const secret = env.ADMIN_GATE_SECRET;
  if (!production && !path && !secret) return { mode: "disabled" };
  // A missing/malformed production configuration locks admin access, not the public site.
  if (!path || path.trim() !== path || !/^\/staff-[a-z0-9-]{24,80}$/.test(path) || !secret || secret.length < 32 || secret.length > 256) return { mode: "locked" };
  return { mode: "enabled", path, secret, secure: production };
}

function signature(config: EnabledConfig, payload: string) {
  return createHmac("sha256", config.secret).update(`sunshine-admin-entry-v1\0${config.path}\0${payload}`).digest("base64url");
}

export function issueAdminGate(config: EnabledConfig, now = Date.now(), seconds = ADMIN_PRELOGIN_SECONDS) {
  if (!Number.isFinite(now) || !Number.isInteger(seconds) || seconds < 1 || seconds > ADMIN_SESSION_GATE_SECONDS) throw new Error("Invalid entry lifetime");
  const payload = `${Math.floor(now / 1000) + seconds}.${randomBytes(16).toString("base64url")}`;
  return `${payload}.${signature(config, payload)}`;
}

export function verifyAdminGate(config: AdminEntryConfig, value: string | undefined, now = Date.now()) {
  if (config.mode === "disabled") return true;
  if (config.mode !== "enabled" || !value || value.trim() !== value || !Number.isFinite(now)) return false;
  const parts = /^(\d{10})\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(value);
  if (!parts) return false;
  const remaining = Number(parts[1]) - Math.floor(now / 1000);
  if (remaining <= 0 || remaining > ADMIN_SESSION_GATE_SECONDS) return false;
  return timingSafeEqual(Buffer.from(parts[3]), Buffer.from(signature(config, `${parts[1]}.${parts[2]}`)));
}

export function adminGateOptions(config: EnabledConfig, maxAge = ADMIN_PRELOGIN_SECONDS) {
  return { httpOnly: true, secure: config.secure, sameSite: "lax" as const, path: "/", maxAge };
}

export function cookieValue(headers: Headers, name = ADMIN_GATE_COOKIE) {
  const values = (headers.get("cookie") ?? "").split(";").map(part => part.trim()).filter(part => part.startsWith(`${name}=`));
  // Ambiguous duplicate cookies fail closed.
  return values.length === 1 ? values[0].slice(name.length + 1) : undefined;
}

export function privateAdminResponse(status = 404) {
  return new Response(status === 404 ? "Not found." : "Unauthorized.", {
    status,
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" },
  });
}
