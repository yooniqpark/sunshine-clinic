import { isIP } from "node:net";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export type ChatRequestLimitConfig = {
  ipPerMinute: number;
  ipPerDay: number;
  globalPerMinute: number;
  globalPerDay: number;
  globalConcurrency: number;
  ipConcurrency: number;
  maxIpBuckets: number;
};

export const DEFAULT_CHAT_REQUEST_LIMITS: Readonly<ChatRequestLimitConfig> = Object.freeze({
  ipPerMinute: 10,
  ipPerDay: 100,
  globalPerMinute: 60,
  globalPerDay: 1000,
  globalConcurrency: 4,
  ipConcurrency: 1,
  maxIpBuckets: 2048,
});

// Config may tighten these budgets, but cannot disable them or exceed hard caps.
const CAPS: ChatRequestLimitConfig = {
  ipPerMinute: 10,
  ipPerDay: 100,
  globalPerMinute: 120,
  globalPerDay: 2000,
  globalConcurrency: 4,
  ipConcurrency: 2,
  maxIpBuckets: 4096,
};
const ENV_KEYS: Record<keyof ChatRequestLimitConfig, string> = {
  ipPerMinute: "CHAT_LIMIT_IP_PER_MINUTE",
  ipPerDay: "CHAT_LIMIT_IP_PER_DAY",
  globalPerMinute: "CHAT_LIMIT_GLOBAL_PER_MINUTE",
  globalPerDay: "CHAT_LIMIT_GLOBAL_PER_DAY",
  globalConcurrency: "CHAT_LIMIT_GLOBAL_CONCURRENCY",
  ipConcurrency: "CHAT_LIMIT_IP_CONCURRENCY",
  maxIpBuckets: "CHAT_LIMIT_MAX_IP_BUCKETS",
};

function boundedConfig(values: Partial<Record<keyof ChatRequestLimitConfig, unknown>>): ChatRequestLimitConfig {
  const config: ChatRequestLimitConfig = { ...DEFAULT_CHAT_REQUEST_LIMITS };
  for (const key of Object.keys(config) as (keyof ChatRequestLimitConfig)[]) {
    const input = values[key];
    const value = typeof input === "string" && /^\d+$/.test(input.trim()) ? Number(input) : input;
    if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) config[key] = Math.min(value, CAPS[key]);
  }
  return config;
}

export function chatRequestLimitConfigFromEnv(env: Record<string, string | undefined> = process.env): ChatRequestLimitConfig {
  const values: Partial<Record<keyof ChatRequestLimitConfig, unknown>> = {};
  for (const key of Object.keys(ENV_KEYS) as (keyof ChatRequestLimitConfig)[]) values[key] = env[ENV_KEYS[key]];
  return boundedConfig(values);
}

export function trustedClientIp(headers: Headers, production: boolean): string | null {
  // The origin must be loopback-only, behind nginx which OVERWRITES X-Real-IP.
  // Never use X-Forwarded-For, Forwarded, session IDs, or other client inputs.
  const raw = headers.get("x-real-ip");
  if (raw === null) return production ? null : "127.0.0.1";
  const ip = raw.trim();
  if (ip.length > 45 || ip.includes("%")) return null;
  const family = isIP(ip);
  if (family === 4) return ip;
  if (family !== 6) return null;
  // WHATWG URL serialization folds IPv6 case, zero padding and compression.
  const canonical = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(canonical);
  if (!mapped) return canonical;
  const high = Number.parseInt(mapped[1], 16);
  const low = Number.parseInt(mapped[2], 16);
  return `${high >>> 8}.${high & 255}.${low >>> 8}.${low & 255}`;
}

type Bucket = { hits: number[]; inFlight: number };
type Admission = { allowed: true; release: () => void } | { allowed: false; retryAfterSeconds: number };
const denied = (retryAfterSeconds: number): Admission => ({ allowed: false, retryAfterSeconds });

function expire(hits: number[], cutoff: number) {
  let count = 0;
  while (count < hits.length && hits[count] <= cutoff) count++;
  if (count) hits.splice(0, count);
}

function rateWait(hits: number[], limit: number, windowMs: number, now: number): number {
  const index = hits.length - limit;
  return index < 0 ? 0 : Math.max(0, hits[index] + windowMs - now);
}

/**
 * Single-process, exact rolling 60-second/24-hour limits, in addition to nginx.
 * Raw canonical IPs are transient memory keys only, never returned or logged.
 * Inactive buckets expire 24 hours after their last admitted request. At capacity
 * deny new IPs instead of evicting live quotas; active leases never expire early.
 * Run one PM2 instance; restarts reset memory. Multiple instances need shared state.
 */
export function createChatRequestLimiter(options: {
  config?: Partial<ChatRequestLimitConfig>;
  now?: () => number;
  production?: boolean;
} = {}) {
  const config = boundedConfig(options.config ?? chatRequestLimitConfigFromEnv());
  const clock = options.now ?? Date.now;
  const production = options.production ?? process.env.NODE_ENV === "production";
  const buckets = new Map<string, Bucket>();
  const globalHits: number[] = [];
  let inFlight = 0;
  let lastNow = 0;
  let nextCleanup = 0;

  function cleanup(now: number, force = false) {
    if (!force && now < nextCleanup) return;
    for (const [ip, bucket] of buckets) {
      const lastHit = bucket.hits[bucket.hits.length - 1];
      if (!bucket.inFlight && (lastHit === undefined || lastHit <= now - DAY_MS)) buckets.delete(ip);
    }
    nextCleanup = now + MINUTE_MS;
  }

  function acquire(headers: Headers): Admission {
    const ip = trustedClientIp(headers, production);
    if (ip === null) return denied(60);
    // A backwards wall-clock adjustment must not refill quotas.
    const now = lastNow = Math.max(lastNow, clock());
    cleanup(now);
    expire(globalHits, now - DAY_MS);
    const bucket = buckets.get(ip);
    if (bucket) expire(bucket.hits, now - DAY_MS);
    const wait = Math.max(
      rateWait(globalHits, config.globalPerMinute, MINUTE_MS, now),
      rateWait(globalHits, config.globalPerDay, DAY_MS, now),
      bucket ? rateWait(bucket.hits, config.ipPerMinute, MINUTE_MS, now) : 0,
      bucket ? rateWait(bucket.hits, config.ipPerDay, DAY_MS, now) : 0,
    );
    if (wait > 0) return denied(Math.ceil(wait / 1000));
    if (inFlight >= config.globalConcurrency || (bucket?.inFlight ?? 0) >= config.ipConcurrency) return denied(1);
    if (!bucket && buckets.size >= config.maxIpBuckets) {
      cleanup(now, true);
      if (buckets.size >= config.maxIpBuckets) return denied(60);
    }

    const admitted = bucket ?? { hits: [], inFlight: 0 };
    if (!bucket) buckets.set(ip, admitted);
    admitted.hits.push(now);
    globalHits.push(now);
    admitted.inFlight++;
    inFlight++;
    let released = false;
    return {
      allowed: true,
      release() {
        if (released) return;
        released = true;
        admitted.inFlight--;
        inFlight--;
      },
    };
  }

  return { acquire, snapshot: () => ({ ipBuckets: buckets.size, inFlight }) };
}

type ChatRequestLimiter = ReturnType<typeof createChatRequestLimiter>;
const errors = {
  ko: "상담 요청이 많습니다. 나중에 다시 시도하시거나 병원으로 문의해 주세요.",
  en: "Too many chat requests. Please try again later or contact the clinic.",
  ja: "お問い合わせが多くなっています。時間をおいて再度お試しいただくか、クリニックにお問い合わせください。",
  zh: "咨询请求较多，请稍后重试或联系医院。",
};

export function withChatRequestLimits(
  handler: (request: Request) => Response | Promise<Response>,
  limiter: ChatRequestLimiter = createChatRequestLimiter(),
) {
  return async (request: Request): Promise<Response> => {
    // No await/body read before admission; parallel requests cannot race the check.
    const admission = limiter.acquire(request.headers);
    if (!admission.allowed) {
      const languages = (request.headers.get("accept-language") ?? "").slice(0, 256).toLowerCase().split(",").map(value => value.trim().split(/[;-]/)[0]);
      const locale = languages.find((value): value is keyof typeof errors => Object.hasOwn(errors, value)) ?? "ko";
      return Response.json({ error: errors[locale] }, {
        status: 429,
        headers: { "Retry-After": String(admission.retryAfterSeconds), "Cache-Control": "no-store" },
      });
    }
    try {
      return await handler(request);
    } finally {
      admission.release();
    }
  };
}
