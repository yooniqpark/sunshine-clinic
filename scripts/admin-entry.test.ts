import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Script } from "node:vm";
import ts from "typescript";
import * as entry from "../lib/admin-entry";
import { trustedClientIp } from "../lib/chat-request-limit";

const NOW = Date.parse("2026-12-20T03:00:00Z");
const ENTRY_PATH = `/staff-${"a".repeat(24)}`;
const SECRET = "synthetic-admin-entry-test-secret-not-production";
const production = { NODE_ENV: "production", ADMIN_ENTRY_PATH: ENTRY_PATH, ADMIN_GATE_SECRET: SECRET };
type EnabledConfig = Extract<entry.AdminEntryConfig, { mode: "enabled" }>;
function enabled(env: Record<string, string | undefined> = production): EnabledConfig {
  const config = entry.adminEntryConfig(env);
  assert.equal(config.mode, "enabled");
  assert(config.mode === "enabled");
  return config;
}

test("production configuration fails closed; only unconfigured development disables the gate", () => {
  assert.deepEqual(entry.adminEntryConfig({ NODE_ENV: "production" }), { mode: "locked" });
  assert.deepEqual(entry.adminEntryConfig({ NODE_ENV: "development" }), { mode: "disabled" });
  assert.deepEqual(entry.adminEntryConfig({}), { mode: "disabled" });
  for (const env of [
    { NODE_ENV: "production", ADMIN_ENTRY_PATH: ENTRY_PATH },
    { NODE_ENV: "production", ADMIN_GATE_SECRET: SECRET },
    { NODE_ENV: "development", ADMIN_ENTRY_PATH: ENTRY_PATH },
    { NODE_ENV: "development", ADMIN_GATE_SECRET: SECRET },
    { ...production, ADMIN_GATE_SECRET: "x".repeat(31) },
    { ...production, ADMIN_GATE_SECRET: "x".repeat(257) },
  ]) assert.deepEqual(entry.adminEntryConfig(env), { mode: "locked" });
  assert.equal(enabled().secure, true);
  assert.equal(enabled({ ...production, NODE_ENV: "development" }).secure, false);
  assert.equal(enabled({ ...production, ADMIN_GATE_SECRET: "x".repeat(32) }).mode, "enabled");
  assert.equal(enabled({ ...production, ADMIN_GATE_SECRET: "x".repeat(256) }).mode, "enabled");
});

test("the private path is exactly /staff- plus 24–80 lowercase letters, digits or hyphens", () => {
  for (const slug of ["a".repeat(24), "a1-".repeat(26) + "ab"]) {
    const path = `/staff-${slug}`;
    assert.equal(enabled({ ...production, ADMIN_ENTRY_PATH: path }).path, path);
  }
  for (const path of [
    "/admin", "/staff-", `/staff-${"a".repeat(23)}`, `/staff-${"a".repeat(81)}`,
    `/staff-${"A".repeat(24)}`, `/staff-${"a_".repeat(12)}`, `${ENTRY_PATH}/`,
    `${ENTRY_PATH}/extra`, `${ENTRY_PATH}?next=/admin`, `${ENTRY_PATH}#fragment`,
    `https://example.test${ENTRY_PATH}`, `/${ENTRY_PATH}`, ` ${ENTRY_PATH}`, `${ENTRY_PATH} `,
    `${ENTRY_PATH}\n`, `${ENTRY_PATH}\r\n`,
  ]) assert.deepEqual(entry.adminEntryConfig({ ...production, ADMIN_ENTRY_PATH: path }), { mode: "locked" }, JSON.stringify(path));
});

test("prelogin gates validate until the exact 900-second expiry and fail closed when locked", () => {
  const config = enabled();
  const gate = entry.issueAdminGate(config, NOW);
  assert.equal(entry.ADMIN_PRELOGIN_SECONDS, 900);
  assert(entry.verifyAdminGate(config, gate, NOW));
  assert(entry.verifyAdminGate(config, gate, NOW + 899_999));
  assert(!entry.verifyAdminGate(config, gate, NOW + 900_000));
  assert(!entry.verifyAdminGate(config, gate, NOW + 901_000));
  assert(!entry.verifyAdminGate({ mode: "locked" }, gate, NOW));
  assert(!entry.verifyAdminGate(config, undefined, NOW));
  assert(entry.verifyAdminGate({ mode: "disabled" }, undefined, NOW));
});

test("session gates have the bounded 28800-second lifetime and invalid lifetime inputs are rejected", () => {
  const config = enabled();
  assert.equal(entry.ADMIN_SESSION_GATE_SECONDS, 28_800);
  const gate = entry.issueAdminGate(config, NOW, entry.ADMIN_SESSION_GATE_SECONDS);
  assert(entry.verifyAdminGate(config, gate, NOW + 28_799_999));
  assert(!entry.verifyAdminGate(config, gate, NOW + 28_800_000));
  for (const seconds of [0, -1, 0.5, 28_801, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => entry.issueAdminGate(config, NOW, seconds), /Invalid entry lifetime/);
  }
  for (const now of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assert.throws(() => entry.issueAdminGate(config, now), /Invalid entry lifetime/);
    assert(!entry.verifyAdminGate(config, gate, now));
  }
  assert(!entry.verifyAdminGate(config, entry.issueAdminGate(config, NOW + 1000, entry.ADMIN_SESSION_GATE_SECONDS), NOW));
});

test("ordinary modified and malformed gate fixtures fail verification", () => {
  const config = enabled();
  const gate = entry.issueAdminGate(config, NOW);
  const [expires, nonce, signature] = gate.split(".");
  const change = (value: string) => `${value[0] === "A" ? "B" : "A"}${value.slice(1)}`;
  for (const value of [
    "", "not-a-gate", `${gate}.extra`, ` ${gate}`, `${gate} `,
    `${expires}.${nonce}.${change(signature)}`, `${expires}.${change(nonce)}.${signature}`,
    `${expires}.${nonce}`, `${expires}..${signature}`, `${expires}.${nonce}.`,
  ]) assert(!entry.verifyAdminGate(config, value, NOW), value === gate ? "original" : "synthetic altered fixture");
  assert(entry.verifyAdminGate(config, gate, NOW));
});

test("secret and private-path rotations invalidate existing gates", () => {
  const config = enabled();
  const gate = entry.issueAdminGate(config, NOW);
  const rotatedSecret = enabled({ ...production, ADMIN_GATE_SECRET: "another-synthetic-secret-not-production-02" });
  const rotatedPath = enabled({ ...production, ADMIN_ENTRY_PATH: `/staff-${"b".repeat(24)}` });
  assert(!entry.verifyAdminGate(rotatedSecret, gate, NOW));
  assert(!entry.verifyAdminGate(rotatedPath, gate, NOW));
  assert(entry.verifyAdminGate(rotatedSecret, entry.issueAdminGate(rotatedSecret, NOW), NOW));
  assert(entry.verifyAdminGate(rotatedPath, entry.issueAdminGate(rotatedPath, NOW), NOW));
});

test("cookie parsing uses an exact name and rejects ambiguous duplicates", () => {
  const name = entry.ADMIN_GATE_COOKIE;
  assert.equal(entry.cookieValue(new Headers()), undefined);
  assert.equal(entry.cookieValue(new Headers({ cookie: `other=1; ${name}=synthetic-value; final=2` })), "synthetic-value");
  for (const cookie of [
    `${name}=first; ${name}=second`, `${name}=same; ${name}=same`,
    `${name}=; ${name}=second`, `${name}-extra=wrong`, `${name.toUpperCase()}=wrong`,
  ]) assert.equal(entry.cookieValue(new Headers({ cookie })), undefined);
  assert.equal(entry.cookieValue(new Headers({ cookie: "custom=value; other=1" }), "custom"), "value");
  const empty = entry.cookieValue(new Headers({ cookie: `${name}=` }));
  assert.equal(empty, "");
  assert(!entry.verifyAdminGate(enabled(), empty, NOW));
});

test("gate cookie options are HttpOnly, root-scoped, SameSite=Lax and Secure in production", () => {
  assert.deepEqual(entry.adminGateOptions(enabled()), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 900 });
  assert.deepEqual(entry.adminGateOptions(enabled(), entry.ADMIN_SESSION_GATE_SECONDS), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 28_800 });
  assert.equal(entry.adminGateOptions(enabled({ ...production, NODE_ENV: "development" })).secure, false);
});

test("private error responses do not cache, leak the entry path or invite indexing", async () => {
  for (const status of [404, 401]) {
    const response = entry.privateAdminResponse(status);
    assert.equal(response.status, status);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(response.headers.get("set-cookie"), null);
    assert.equal(await response.text(), status === 404 ? "Not found." : "Unauthorized.");
  }
});

type TestSession = { user?: { role?: string } } | null;
type CookieRecord = { name: string; value: string; options: ReturnType<typeof entry.adminGateOptions> };
type ProxyRequest = { url: string; method: string; headers: Headers; nextUrl: URL; auth?: TestSession };

/** Exercise actual proxy cookie branches, with all Auth.js/Next/Core I/O replaced. */
function proxyHarness(env: Record<string, string | undefined> = production) {
  const state = { session: null as TestSession, coreCalls: 0, cookies: [] as CookieRecord[] };
  const response = (status = 200, location?: URL) => Object.assign(new Response(null, {
    status,
    headers: location ? { location: location.toString() } : {},
  }), { cookies: { set: (name: string, value: string, options: CookieRecord["options"]) => { state.cookies.push({ name, value, options }); } } });
  const entryImports = {
    ...entry,
    adminEntryConfig: () => entry.adminEntryConfig(env),
    issueAdminGate: (config: EnabledConfig, now = NOW, seconds = entry.ADMIN_PRELOGIN_SECONDS) => entry.issueAdminGate(config, now, seconds),
    verifyAdminGate: (config: entry.AdminEntryConfig, value: string | undefined) => entry.verifyAdminGate(config, value, NOW),
  };
  const imports: Record<string, unknown> = {
    "next/server": {
      NextResponse: { next: () => response(), redirect: (location: URL, status: number) => response(status, location) },
      NextRequest: class { constructor() { throw new Error("Unexpected NextRequest construction in entry test"); } },
    },
    "@yooniqpark/clinic-core/proxy": { __esModule: true, default: async () => { state.coreCalls++; return response(); } },
    "@yooniqpark/clinic-core/auth": {
      auth: (handler: (request: ProxyRequest, event: object) => Promise<Response>) => async (request: ProxyRequest, event: object) => handler({ ...request, auth: state.session }, event),
    },
    "next-intl/middleware": { __esModule: true, default: () => () => { throw new Error("Unexpected locale middleware call"); } },
    "@/i18n/routing": { routing: { localePrefix: "always" } },
    "@/lib/admin-entry": entryImports,
    "@/lib/chat-request-limit": { trustedClientIp },
  };
  const source = readFileSync(new URL("../proxy.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const compiledModule = { exports: {} as Record<string, unknown> };
  const factory = new Script(`(function(require, exports, module) {\n${compiled.outputText}\n})`, { filename: "admin-entry-proxy-fixture.js" }).runInNewContext({
    URL, Headers, Response, Date: { now: () => NOW }, process: { env },
  });
  factory((name: string) => {
    assert(Object.hasOwn(imports, name), `Unexpected proxy import: ${name}`);
    return imports[name];
  }, compiledModule.exports, compiledModule);
  const proxy = compiledModule.exports.default as (request: ProxyRequest, event: object) => Promise<Response>;
  return {
    state,
    run: (pathname: string, cookie?: string, method = "GET") => {
      const url = new URL(pathname, "https://clinic.example.test");
      return proxy({ url: url.toString(), method, nextUrl: url, headers: new Headers(cookie ? { cookie } : {}) }, {});
    },
  };
}

test("only an exact private-entry GET issues a 900-second prelogin cookie", async () => {
  const harness = proxyHarness();
  const response = await harness.run(ENTRY_PATH);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "https://clinic.example.test/admin/login");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(harness.state.coreCalls, 0);
  assert.equal(harness.state.cookies.length, 1);
  const cookie = harness.state.cookies[0];
  assert.equal(cookie.name, entry.ADMIN_GATE_COOKIE);
  assert.deepEqual(cookie.options, entry.adminGateOptions(enabled()));
  assert(entry.verifyAdminGate(enabled(), cookie.value, NOW + 899_999));
  assert(!entry.verifyAdminGate(enabled(), cookie.value, NOW + 900_000));

  for (const [pathname, method] of [[ENTRY_PATH, "POST"], [`${ENTRY_PATH}/extra`, "GET"], [`${ENTRY_PATH}/`, "GET"]]) {
    const other = proxyHarness();
    await other.run(pathname, undefined, method);
    assert.equal(other.state.cookies.length, 0);
  }
});

test("only an authenticated ADMIN session renews a gate for 28800 seconds", async () => {
  const harness = proxyHarness();
  harness.state.session = { user: { role: "ADMIN" } };
  const response = await harness.run("/admin/chats");
  assert.equal(response.status, 200);
  assert.equal(harness.state.coreCalls, 0);
  assert.equal(harness.state.cookies.length, 1);
  const cookie = harness.state.cookies[0];
  assert.deepEqual(cookie.options, entry.adminGateOptions(enabled(), 28_800));
  assert(entry.verifyAdminGate(enabled(), cookie.value, NOW + 28_799_999));
  assert(!entry.verifyAdminGate(enabled(), cookie.value, NOW + 28_800_000));

  const gate = entry.issueAdminGate(enabled(), NOW);
  for (const session of [null, {}, { user: { role: "EDITOR" } }, { user: { role: "admin" } }]) {
    const other = proxyHarness();
    other.state.session = session;
    const login = await other.run("/admin/login", `${entry.ADMIN_GATE_COOKIE}=${gate}`);
    assert.equal(login.status, 200);
    assert.equal(other.state.cookies.length, 0);
    const page = await other.run("/admin/chats", `${entry.ADMIN_GATE_COOKIE}=${gate}`);
    assert.equal(page.status, 303);
    assert.equal(new URL(page.headers.get("location")!).pathname, "/admin/login");
    assert.equal(other.state.cookies.length, 0);
  }
});

test("locked configuration or missing gate/session prevents private admin access", async () => {
  const missing = proxyHarness();
  assert.equal((await missing.run("/admin/login")).status, 404);
  assert.equal(missing.state.cookies.length, 0);
  const locked = proxyHarness({ NODE_ENV: "production" });
  locked.state.session = { user: { role: "ADMIN" } };
  assert.equal((await locked.run("/admin/chats")).status, 404);
  assert.equal(locked.state.cookies.length, 0);
});
