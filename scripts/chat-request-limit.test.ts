import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  chatRequestLimitConfigFromEnv,
  createChatRequestLimiter,
  DEFAULT_CHAT_REQUEST_LIMITS,
  trustedClientIp,
  withChatRequestLimits,
  type ChatRequestLimitConfig,
} from "../lib/chat-request-limit";
import { createClinicChatHandler } from "../lib/clinic-chat-handler";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
type Limiter = ReturnType<typeof createChatRequestLimiter>;
const headers = (ip?: string, extra: Record<string, string> = {}) => new Headers({
  ...extra,
  ...(ip === undefined ? {} : { "x-real-ip": ip }),
});
const request = (ip?: string, extra: Record<string, string> = {}, body: Record<string, unknown> = {}) => new Request("http://localhost/api/chat", {
  method: "POST",
  headers: headers(ip, extra),
  body: JSON.stringify({ message: "Hello", ...body }),
});
function fixture(config: Partial<ChatRequestLimitConfig> = {}) {
  let now = 0;
  const limiter = createChatRequestLimiter({ config, production: true, now: () => now });
  return { limiter, at: (time: number) => { now = time; } };
}
function admit(limiter: Limiter, ip = "198.51.100.1") {
  const result = limiter.acquire(headers(ip));
  assert(result.allowed, "expected admission");
  return result;
}
function block(limiter: Limiter, ip = "198.51.100.1") {
  const result = limiter.acquire(headers(ip));
  assert(!result.allowed, "expected rejection");
  return result;
}

test("environment defaults, positive integers and hard caps cannot disable budgets", () => {
  assert.deepEqual(chatRequestLimitConfigFromEnv({}), DEFAULT_CHAT_REQUEST_LIMITS);
  for (const value of ["", "0", "-1", "NaN", "Infinity", "1e3", "1.5", "9007199254740992"]) {
    assert.equal(chatRequestLimitConfigFromEnv({ CHAT_LIMIT_IP_PER_MINUTE: value }).ipPerMinute, 10, value);
  }
  const config = chatRequestLimitConfigFromEnv({
    CHAT_LIMIT_IP_PER_MINUTE: "9999",
    CHAT_LIMIT_IP_PER_DAY: "9999",
    CHAT_LIMIT_GLOBAL_PER_MINUTE: "9999",
    CHAT_LIMIT_GLOBAL_PER_DAY: "9999",
    CHAT_LIMIT_GLOBAL_CONCURRENCY: "9999",
    CHAT_LIMIT_IP_CONCURRENCY: "9999",
    CHAT_LIMIT_MAX_IP_BUCKETS: "9999",
  });
  assert.deepEqual(config, {
    ipPerMinute: 10, ipPerDay: 100, globalPerMinute: 120, globalPerDay: 2000,
    globalConcurrency: 4, ipConcurrency: 2, maxIpBuckets: 4096,
  });
  assert.equal(chatRequestLimitConfigFromEnv({ CHAT_LIMIT_GLOBAL_PER_DAY: " 30 " }).globalPerDay, 30);
  const { limiter } = fixture({ ipPerMinute: 0, globalConcurrency: Number.POSITIVE_INFINITY });
  for (let index = 0; index < 10; index++) admit(limiter).release();
  block(limiter);
});

test("default per-IP minute budget admits ten, retries with ceiling seconds, and resets exactly", () => {
  const { limiter, at } = fixture();
  for (let index = 0; index < 10; index++) admit(limiter).release();
  assert.equal(block(limiter).retryAfterSeconds, 60);
  at(MINUTE - 1);
  assert.equal(block(limiter).retryAfterSeconds, 1);
  at(MINUTE);
  admit(limiter).release();
});

test("rolling minute windows cannot be bypassed at a wall-clock minute boundary", () => {
  const { limiter, at } = fixture();
  at(MINUTE - 500);
  for (let index = 0; index < 10; index++) admit(limiter).release();
  at(MINUTE);
  assert.equal(block(limiter).retryAfterSeconds, 60);
  at(2 * MINUTE - 501);
  assert.equal(block(limiter).retryAfterSeconds, 1);
  at(2 * MINUTE - 500);
  admit(limiter).release();
});

test("default per-IP day budget is one hundred across minute resets, with rolling expiry", () => {
  const { limiter, at } = fixture();
  for (let minute = 0; minute < 10; minute++) {
    at(minute * MINUTE);
    for (let index = 0; index < 10; index++) admit(limiter).release();
  }
  at(10 * MINUTE);
  assert.equal(block(limiter).retryAfterSeconds, (DAY - 10 * MINUTE) / 1000);
  at(DAY - 1);
  assert.equal(block(limiter).retryAfterSeconds, 1);
  at(DAY);
  for (let index = 0; index < 10; index++) admit(limiter).release();
  assert.equal(block(limiter).retryAfterSeconds, 60);
});

test("denied attempts neither consume budget nor extend its expiry", () => {
  const { limiter, at } = fixture({ ipPerMinute: 1, globalPerDay: 2 });
  admit(limiter).release();
  for (const time of [10_000, 30_000, 59_999]) { at(time); block(limiter); }
  at(MINUTE);
  admit(limiter).release();
  assert.equal(block(limiter, "198.51.100.2").retryAfterSeconds, (DAY - MINUTE) / 1000);
});

test("global minute and day limits cover clients rotating through different IPs", () => {
  const minute = fixture({ globalPerMinute: 2 });
  admit(minute.limiter, "198.51.100.1").release();
  admit(minute.limiter, "198.51.100.2").release();
  assert.equal(block(minute.limiter, "198.51.100.3").retryAfterSeconds, 60);
  minute.at(MINUTE);
  admit(minute.limiter, "198.51.100.3").release();

  const day = fixture({ globalPerDay: 3 });
  for (let index = 0; index < 3; index++) {
    day.at(index * MINUTE);
    admit(day.limiter, `198.51.100.${index + 1}`).release();
  }
  day.at(3 * MINUTE);
  assert.equal(block(day.limiter, "198.51.100.4").retryAfterSeconds, (DAY - 3 * MINUTE) / 1000);
  day.at(DAY);
  admit(day.limiter, "198.51.100.4").release();
  block(day.limiter, "198.51.100.5");
});

test("default global budgets enforce sixty per minute and one thousand per rolling day", () => {
  const { limiter, at } = fixture();
  for (let index = 0; index < 1000; index++) {
    at(Math.floor(index / 60) * MINUTE);
    admit(limiter, `198.18.${Math.floor(index / 256)}.${index % 256}`).release();
    if (index === 59) assert.equal(block(limiter, "198.19.0.1").retryAfterSeconds, 60);
  }
  at(17 * MINUTE);
  assert.equal(block(limiter, "198.19.0.1").retryAfterSeconds, (DAY - 17 * MINUTE) / 1000);
  at(DAY - 1);
  assert.equal(block(limiter, "198.19.0.1").retryAfterSeconds, 1);
  at(DAY);
  admit(limiter, "198.19.0.1").release();
});

test("global concurrency is four, per-IP is one, and release is idempotent", () => {
  const { limiter } = fixture();
  const leases = Array.from({ length: 4 }, (_, index) => admit(limiter, `198.51.100.${index + 1}`));
  assert.equal(block(limiter, "198.51.100.5").retryAfterSeconds, 1);
  assert.equal(block(limiter).retryAfterSeconds, 1);
  assert.deepEqual(limiter.snapshot(), { ipBuckets: 4, inFlight: 4 });
  leases[0].release();
  leases[0].release();
  assert.equal(limiter.snapshot().inFlight, 3);
  const fifth = admit(limiter, "198.51.100.5");
  for (const lease of leases) lease.release();
  fifth.release();
  assert.equal(limiter.snapshot().inFlight, 0);

  const two = fixture({ ipConcurrency: 2 });
  const first = admit(two.limiter);
  const second = admit(two.limiter);
  block(two.limiter);
  first.release(); second.release();
});

test("concurrency rejection does not spend global or IP rate tokens", () => {
  const { limiter } = fixture({ globalPerDay: 2, globalConcurrency: 1 });
  const first = admit(limiter);
  for (let index = 0; index < 10; index++) block(limiter, "198.51.100.2");
  first.release();
  admit(limiter, "198.51.100.2").release();
  block(limiter, "198.51.100.3");
});

test("bounded map fails closed for new IPs, preserves existing quotas and removes expired buckets", () => {
  const { limiter, at } = fixture({ maxIpBuckets: 2, ipPerMinute: 1 });
  admit(limiter, "198.51.100.1").release();
  admit(limiter, "198.51.100.2").release();
  block(limiter, "198.51.100.3");
  block(limiter, "198.51.100.1");
  assert.deepEqual(limiter.snapshot(), { ipBuckets: 2, inFlight: 0 });
  at(DAY - 1);
  block(limiter, "198.51.100.3");
  at(DAY);
  admit(limiter, "198.51.100.3").release();
  assert.deepEqual(limiter.snapshot(), { ipBuckets: 1, inFlight: 0 });
});

test("many unique identities cannot grow the map past its configured bound", () => {
  const { limiter } = fixture({ maxIpBuckets: 3 });
  let accepted = 0;
  for (let index = 0; index < 2000; index++) {
    const result = limiter.acquire(headers(`198.18.${Math.floor(index / 256)}.${index % 256}`));
    if (result.allowed) { accepted++; result.release(); }
  }
  assert.equal(accepted, 3);
  assert.deepEqual(limiter.snapshot(), { ipBuckets: 3, inFlight: 0 });
});

test("active leases survive TTL expiry and capacity cleanup until actually released", () => {
  const { limiter, at } = fixture({ maxIpBuckets: 1 });
  const first = admit(limiter);
  at(DAY + 1);
  block(limiter);
  block(limiter, "198.51.100.2");
  assert.deepEqual(limiter.snapshot(), { ipBuckets: 1, inFlight: 1 });
  first.release();
  const second = admit(limiter, "198.51.100.2");
  first.release();
  assert.deepEqual(limiter.snapshot(), { ipBuckets: 1, inFlight: 1 });
  second.release();
});

test("backwards clock changes do not refill a rate window", () => {
  const { limiter, at } = fixture({ ipPerMinute: 1 });
  at(100_000);
  admit(limiter).release();
  at(0);
  assert.equal(block(limiter).retryAfterSeconds, 60);
  at(159_999);
  assert.equal(block(limiter).retryAfterSeconds, 1);
  at(160_000);
  admit(limiter).release();
});

test("production fails closed on absent or invalid X-Real-IP, regardless of other proxy headers", () => {
  const { limiter } = fixture();
  for (const ip of [undefined, "", "unknown", "198.51.100.1, 198.51.100.2", "198.51.100.1:443", "[2001:db8::1]", "fe80::1%en0", "999.1.1.1", "0192.0.2.1"]) {
    const input = headers(ip, {
      "x-forwarded-for": "198.51.100.1", forwarded: "for=198.51.100.1", "cf-connecting-ip": "198.51.100.1",
    });
    assert.equal(trustedClientIp(input, true), null, String(ip));
    const result = limiter.acquire(input);
    assert(!result.allowed, String(ip));
  }
  assert.deepEqual(limiter.snapshot(), { ipBuckets: 0, inFlight: 0 });
});

test("development alone has one deterministic absent-header identity, not XFF identities", () => {
  const limiter = createChatRequestLimiter({ production: false, now: () => 0, config: { ipPerMinute: 1 } });
  const first = limiter.acquire(headers());
  assert(first.allowed); first.release();
  assert(!limiter.acquire(headers(undefined, { "x-forwarded-for": "198.51.100.2" })).allowed);
  block(limiter, "127.0.0.1");
  assert(!limiter.acquire(headers("invalid", { "x-forwarded-for": "198.51.100.3" })).allowed);
  assert.equal(limiter.snapshot().ipBuckets, 1);
});

test("IPv6 case, compression and IPv4-mapped spellings share canonical buckets", () => {
  for (const forms of [
    ["198.51.100.1", "::ffff:198.51.100.1", "::FFFF:C633:6401", "0:0:0:0:0:ffff:c633:6401"],
    ["2001:db8::1", "2001:0DB8:0000:0000:0000:0000:0000:0001", "2001:DB8:0::1"],
    ["0.0.0.0", "::FFFF:0.0.0.0", "::ffff:0:0"],
  ]) {
    const { limiter } = fixture({ ipPerMinute: 1 });
    admit(limiter, forms[0]).release();
    for (const ip of forms.slice(1)) {
      assert.equal(trustedClientIp(headers(ip), true), forms[0]);
      block(limiter, ip);
    }
    assert.equal(limiter.snapshot().ipBuckets, 1);
  }
});

test("denial precedes parsing, knowledge, model and logging; spoofed headers and sessions cannot bypass", async () => {
  const calls = { knowledge: 0, complete: 0, log: 0 };
  const { limiter } = fixture({ ipPerMinute: 1 });
  const handler = withChatRequestLimits(createClinicChatHandler({
    enabled: () => true,
    knowledge: async () => { calls.knowledge++; return { documents: [], phone: "", pagePath: null }; },
    complete: async () => { calls.complete++; return { content: JSON.stringify({ answer: "Hello!", booking: false, sourceIds: [] }), model: "fixture" }; },
    log: async () => { calls.log++; },
  }), limiter);
  assert.equal((await handler(request("198.51.100.1", {}, { locale: "en", sessionId: "first" }))).status, 200);
  const blocked = request("198.51.100.1", {
    "x-forwarded-for": "198.51.100.2", forwarded: "for=198.51.100.3", "x-client-ip": "198.51.100.4", "accept-language": "en-US,en;q=0.9",
  }, { locale: "en", sessionId: "different" });
  const response = await handler(blocked);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);
  const body = await response.json();
  assert.match(body.error, /try again later/);
  assert.deepEqual(Object.keys(body), ["error"]);
  assert(!body.error.includes("198.51.100"));
  assert.equal(blocked.bodyUsed, false);
  assert.deepEqual(calls, { knowledge: 1, complete: 1, log: 1 });
});

test("admission is synchronous before handler awaits and parallel denials never execute it", async () => {
  const { limiter } = fixture();
  let finish!: () => void;
  const gate = new Promise<void>(resolve => { finish = resolve; });
  let calls = 0;
  const handler = withChatRequestLimits(async () => { calls++; await gate; return Response.json({ answer: "fixture" }); }, limiter);
  const pending: Promise<Response>[] = [];
  try {
    pending.push(handler(request("198.51.100.1")));
    assert.equal(limiter.snapshot().inFlight, 1);
    assert.equal((await handler(request("198.51.100.1"))).status, 429);
    for (let index = 2; index <= 4; index++) pending.push(handler(request(`198.51.100.${index}`)));
    assert.equal((await handler(request("198.51.100.5"))).status, 429);
    assert.equal(calls, 4);
    assert.equal(limiter.snapshot().inFlight, 4);
  } finally {
    finish();
    assert((await Promise.all(pending)).every(response => response.status === 200));
  }
  assert.equal(limiter.snapshot().inFlight, 0);
});

test("wrapper finally releases successful responses, error responses, synchronous throws and rejections", async () => {
  for (const behavior of ["success", "error-response", "throw", "reject"] as const) {
    const { limiter } = fixture();
    const handler = withChatRequestLimits(() => {
      if (behavior === "throw") throw new Error("fixture sync failure");
      if (behavior === "reject") return Promise.reject(new Error("fixture async failure"));
      return Response.json({}, { status: behavior === "success" ? 200 : 503 });
    }, limiter);
    if (behavior === "throw" || behavior === "reject") await assert.rejects(handler(request("198.51.100.1")), /fixture/);
    else assert.equal((await handler(request("198.51.100.1"))).status, behavior === "success" ? 200 : 503);
    assert.equal(limiter.snapshot().inFlight, 0);
    admit(limiter).release();
  }
});

test("rate errors use safe supported-language strings and an unknown-language Korean fallback", async () => {
  const { limiter } = fixture();
  let calls = 0;
  const handler = withChatRequestLimits(() => { calls++; return Response.json({}); }, limiter);
  for (const [language, text] of [["en-US,en;q=0.9", "Too many"], ["ja-JP", "お問い合わせ"], ["zh-Hans", "咨询"], ["ko-KR", "상담"], ["toString", "상담"]]) {
    // Missing trusted IP intentionally fails before the fake handler, without I/O.
    const response = await handler(request(undefined, { "accept-language": language }));
    assert.equal(response.status, 429);
    assert((await response.json()).error.includes(text));
    assert.equal(response.headers.get("retry-after"), "60");
  }
  assert.equal(calls, 0);
});

test("app-owned POST wraps the existing clinic handler with limits", () => {
  const route = readFileSync(new URL("../app/api/chat/route.ts", import.meta.url), "utf8");
  assert.match(route, /export const POST = withChatRequestLimits\(createClinicChatHandler\(/);
  assert.match(route, /export const runtime = "nodejs"/);
});
