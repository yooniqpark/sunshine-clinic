import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Script } from "node:vm";
import ts from "typescript";
import * as entry from "../lib/admin-entry";
import { trustedClientIp } from "../lib/chat-request-limit";

const NOW = Date.parse("2026-12-20T03:00:00Z");
const CALLBACK = "/api/auth/callback/credentials";
const IP = "198.51.100.1";
const production = {
  NODE_ENV: "production",
  ADMIN_ENTRY_PATH: `/staff-${"a".repeat(24)}`,
  ADMIN_GATE_SECRET: "synthetic-auth-route-test-secret-not-production",
};
const config = entry.adminEntryConfig(production);
assert(config.mode === "enabled");
const enabledConfig = config;
const routeSource = readFileSync(new URL("../app/api/auth/[...nextauth]/route.ts", import.meta.url), "utf8");
const coreRoot = new URL("../node_modules/@yooniqpark/clinic-core/lib/", import.meta.url);
const storeSource = readFileSync(new URL("request-limit-store.ts", coreRoot), "utf8");
const rateLimitSource = readFileSync(new URL("rate-limit.ts", coreRoot), "utf8");

type RateResult = { ok: true; remaining: number } | { ok: false; retryAfterSec: number };
type RateLimit = (key: string, limit: number, windowSec: number, lockSec?: number) => RateResult;
type LimitCall = { key: string; limit: number; windowSec: number; lockSec?: number };
type Route = { GET: (request: Request) => Promise<Response>; POST: (request: Request) => Promise<Response>; runtime: string };

/** Transpile current modules, allowing only explicit non-networking imports. */
function executeModule(source: string, filename: string, imports: Record<string, unknown>, globals: Record<string, unknown>) {
  const compiled = ts.transpileModule(source, {
    fileName: filename,
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  });
  const errors = compiled.diagnostics?.filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error) ?? [];
  assert.equal(errors.length, 0, errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, "\n")).join("\n"));
  const compiledModule = { exports: {} as Record<string, unknown> };
  const factory = new Script(`(function(require, exports, module) {\n${compiled.outputText}\n})`, { filename }).runInNewContext(globals);
  factory((name: string) => {
    assert(Object.hasOwn(imports, name), `Unexpected auth-route test import: ${name}`);
    return imports[name];
  }, compiledModule.exports, compiledModule);
  return compiledModule.exports;
}

function authHarness(env: Record<string, string | undefined> = production) {
  const state = {
    now: NOW,
    coreRequests: [] as Request[],
    getRequests: [] as Request[],
    limitCalls: [] as LimitCall[],
    ipModes: [] as boolean[],
  };
  const clock = { now: () => state.now };
  // Use the actual bounded Core store in a fresh VM; no global maps or live timers.
  const store = executeModule(storeSource, "core-request-limit-store-fixture.ts", {}, {
    Date: clock,
    setInterval: () => ({ unref: () => undefined }),
  });
  const rateModule = executeModule(rateLimitSource, "core-rate-limit-fixture.ts", { "./request-limit-store": store }, { Date: clock });
  const coreRateLimit = rateModule.rateLimit as RateLimit;
  const coreResponse = Response.json({ from: "synthetic-core-auth" });
  const coreGet = async (request: Request) => { state.getRequests.push(request); return coreResponse; };
  const corePost = async (request: Request) => { state.coreRequests.push(request); return coreResponse; };
  const route = executeModule(routeSource, "admin-auth-route-fixture.ts", {
    "@yooniqpark/clinic-core/api/auth": { GET: coreGet, POST: corePost },
    "@yooniqpark/clinic-core/lib/rate-limit": {
      rateLimit: (key: string, limit: number, windowSec: number, lockSec?: number) => {
        state.limitCalls.push({ key, limit, windowSec, lockSec });
        return coreRateLimit(key, limit, windowSec, lockSec);
      },
    },
    "@/lib/admin-entry": {
      ...entry,
      adminEntryConfig: () => entry.adminEntryConfig(env),
      verifyAdminGate: (current: entry.AdminEntryConfig, value: string | undefined) => entry.verifyAdminGate(current, value, state.now),
    },
    "@/lib/chat-request-limit": {
      trustedClientIp: (headers: Headers, mode: boolean) => { state.ipModes.push(mode); return trustedClientIp(headers, mode); },
    },
  }, { URL, Response, process: { env } }) as unknown as Route;
  return {
    route, state, coreGet, coreResponse, coreRateLimit,
    request: (extra: Record<string, string> = {}, pathname = CALLBACK) => new Request(new URL(pathname, "https://clinic.example.test"), {
      method: "POST",
      headers: {
        "x-real-ip": IP,
        cookie: `${entry.ADMIN_GATE_COOKIE}=${entry.issueAdminGate(enabledConfig, state.now)}`,
        ...extra,
      },
      body: JSON.stringify({ email: "synthetic-admin@example.test", password: "synthetic-not-a-real-password" }),
    }),
  };
}

test("GET remains the exact Core export, including under locked production configuration", async () => {
  const harness = authHarness({ NODE_ENV: "production" });
  assert.equal(harness.route.GET, harness.coreGet);
  assert.equal(harness.route.runtime, "nodejs");
  const request = new Request("https://clinic.example.test/api/auth/session");
  assert.equal(await harness.route.GET(request), harness.coreResponse);
  assert.deepEqual(harness.state.getRequests, [request]);
  assert.equal(harness.state.limitCalls.length, 0);
  assert.equal(harness.state.ipModes.length, 0);
});

test("credentials POST without a gate stops before IP checks, rate limits or Core", async () => {
  for (const pathname of [CALLBACK, `${CALLBACK}/`, `${CALLBACK}?redirect=false`]) {
    const harness = authHarness();
    const request = harness.request({}, pathname);
    request.headers.delete("cookie");
    const response = await harness.route.POST(request);
    assert.equal(response.status, 404);
    assert.equal(await response.text(), "Not found.");
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(request.bodyUsed, false);
    assert.equal(harness.state.coreRequests.length, 0);
    assert.equal(harness.state.limitCalls.length, 0);
    assert.equal(harness.state.ipModes.length, 0);
  }
});

test("expired, malformed, duplicate and configuration-invalid gates cannot reach Core", async () => {
  const name = entry.ADMIN_GATE_COOKIE;
  const valid = entry.issueAdminGate(enabledConfig, NOW);
  const expired = entry.issueAdminGate(enabledConfig, NOW - entry.ADMIN_PRELOGIN_SECONDS * 1000);
  for (const cookie of [
    `${name}=not-a-gate`, `${name}=${expired}`, `${name}=${valid}; ${name}=${valid}`,
    `${name}=; ${name}=${valid}`, `other-${name}=${valid}`,
  ]) {
    const harness = authHarness();
    assert.equal((await harness.route.POST(harness.request({ cookie }))).status, 404);
    assert.equal(harness.state.coreRequests.length, 0);
    assert.equal(harness.state.limitCalls.length, 0);
  }
  for (const env of [
    { NODE_ENV: "production" },
    { ...production, ADMIN_GATE_SECRET: "different-synthetic-secret-not-production" },
    { ...production, ADMIN_ENTRY_PATH: `/staff-${"b".repeat(24)}` },
  ]) {
    const harness = authHarness(env);
    assert.equal((await harness.route.POST(harness.request())).status, 404);
    assert.equal(harness.state.coreRequests.length, 0);
    assert.equal(harness.state.limitCalls.length, 0);
  }
});

test("valid gate and trusted IP pass the original request to Core without consuming its body", async () => {
  const harness = authHarness();
  const request = harness.request();
  assert.equal(await harness.route.POST(request), harness.coreResponse);
  assert.deepEqual(harness.state.coreRequests, [request]);
  assert.equal(request.bodyUsed, false);
  assert.deepEqual(harness.state.ipModes, [true]);
  assert.deepEqual(harness.state.limitCalls, [{ key: `login-route:${IP}`, limit: 5, windowSec: 900, lockSec: 900 }]);
});

test("missing or invalid production X-Real-IP fails closed even with supplied forwarding headers", async () => {
  for (const ip of [undefined, "", "unknown", "198.51.100.1, 198.51.100.2", "198.51.100.1:443", "[2001:db8::1]", "fe80::1%eth0"]) {
    const harness = authHarness();
    const request = harness.request({ "x-forwarded-for": IP, forwarded: `for=${IP}`, "cf-connecting-ip": IP });
    if (ip === undefined) request.headers.delete("x-real-ip");
    else request.headers.set("x-real-ip", ip);
    assert.equal((await harness.route.POST(request)).status, 404, String(ip));
    assert.equal(harness.state.coreRequests.length, 0);
    assert.equal(harness.state.limitCalls.length, 0);
    assert.equal(request.bodyUsed, false);
  }
});

test("sixth credential attempt returns a JSON redirect envelope, retry metadata and no Core call", async () => {
  const harness = authHarness();
  for (let index = 0; index < 5; index++) {
    const request = harness.request({
      "x-forwarded-for": `198.51.100.${index + 2}`,
      forwarded: `for=198.51.100.${index + 20}`,
    }, index % 2 ? `${CALLBACK}/` : `${CALLBACK}?attempt=${index}`);
    assert.equal((await harness.route.POST(request)).status, 200);
  }
  const request = harness.request({ "x-auth-return-redirect": "1", "x-forwarded-for": "203.0.113.5" });
  const response = await harness.route.POST(request);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "900");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("location"), null);
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);
  const body = await response.json();
  assert.equal(body.error, "too-many-attempts");
  const destination = new URL(body.url);
  assert.equal(destination.origin, "https://clinic.example.test");
  assert.equal(destination.pathname, "/admin/login");
  assert.equal(destination.searchParams.get("error"), "too-many-attempts");
  assert.equal(destination.searchParams.get("retry"), "900");
  assert.equal(destination.searchParams.get("code"), "900");
  assert.equal(harness.state.coreRequests.length, 5);
  assert.equal(request.bodyUsed, false);
  assert(harness.state.limitCalls.every(call => call.key === `login-route:${IP}`));
});

test("login-route and Core login buckets share a store without double-counting each other", async () => {
  const harness = authHarness();
  const coreProxySource = readFileSync(new URL("../node_modules/@yooniqpark/clinic-core/proxy.ts", import.meta.url), "utf8");
  assert.match(coreProxySource, /rateLimit\(`login:\$\{ip\}`, 5, 900, 900\)/);
  for (let index = 0; index < 5; index++) {
    assert(harness.coreRateLimit(`login:${IP}`, 5, 900, 900).ok, `Core proxy attempt ${index + 1}`);
    assert.equal((await harness.route.POST(harness.request())).status, 200, `Route attempt ${index + 1}`);
  }
  assert(!harness.coreRateLimit(`login:${IP}`, 5, 900, 900).ok);
  assert.equal((await harness.route.POST(harness.request())).status, 429);
  assert.equal(harness.state.coreRequests.length, 5);
  assert(harness.state.limitCalls.every(call => call.key === `login-route:${IP}`));
});

test("canonical IP spellings share a route budget while distinct trusted IPs do not", async () => {
  const harness = authHarness();
  const forms = [IP, "::ffff:198.51.100.1", "::FFFF:C633:6401", "0:0:0:0:0:ffff:c633:6401", IP];
  for (const ip of forms) assert.equal((await harness.route.POST(harness.request({ "x-real-ip": ip }))).status, 200);
  assert.equal((await harness.route.POST(harness.request({ "x-real-ip": "::ffff:c633:6401" }))).status, 429);
  assert.equal((await harness.route.POST(harness.request({ "x-real-ip": "198.51.100.2" }))).status, 200);
  assert.equal(harness.state.coreRequests.length, 6);
});

test("route lock retry decreases and the 900-second lock expires without permanent quota claims", async () => {
  const harness = authHarness();
  for (let index = 0; index < 5; index++) await harness.route.POST(harness.request());
  assert.equal((await harness.route.POST(harness.request())).status, 429);
  harness.state.now = NOW + 899_001;
  const locked = await harness.route.POST(harness.request());
  assert.equal(locked.status, 429);
  assert.equal(locked.headers.get("retry-after"), "1");
  harness.state.now = NOW + 900_000;
  assert.equal((await harness.route.POST(harness.request())).status, 200);
  // A fresh module/store models the documented process-restart reset, not persistence.
  const restarted = authHarness();
  assert.equal((await restarted.route.POST(restarted.request())).status, 200);
});

test("unconfigured development keeps login available with one deterministic missing-header IP", async () => {
  const harness = authHarness({ NODE_ENV: "development" });
  const request = harness.request();
  request.headers.delete("cookie");
  request.headers.delete("x-real-ip");
  assert.equal((await harness.route.POST(request)).status, 200);
  assert.deepEqual(harness.state.ipModes, [false]);
  assert.equal(harness.state.limitCalls[0].key, "login-route:127.0.0.1");
});

test("other Auth.js POST endpoints retain the unchanged Core behavior", async () => {
  const harness = authHarness({ NODE_ENV: "production" });
  for (const pathname of ["/api/auth/signout", "/api/auth/session", "/api/auth/csrf", "/api/auth/callback/other-provider"]) {
    const request = harness.request({}, pathname);
    request.headers.delete("cookie");
    request.headers.delete("x-real-ip");
    assert.equal(await harness.route.POST(request), harness.coreResponse);
  }
  assert.equal(harness.state.coreRequests.length, 4);
  assert.equal(harness.state.limitCalls.length, 0);
  assert.equal(harness.state.ipModes.length, 0);
});
