import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import sharp from "sharp";
import {
  getNewYearGreetingSeed,
  isNewYearGreetingActive, nextNewYearGreetingBoundary,
  NEW_YEAR_GREETING_STARTS_AT, NEW_YEAR_GREETING_ENDS_AT,
  NEW_YEAR_GREETING_MANAGED_SLUG, NEW_YEAR_GREETING_POSTER, NEW_YEAR_GREETING_POSTER_SIZE, newYearGreetingCopy,
} from "../lib/new-year-greeting";
import { getJanuaryEventSeed, JANUARY_EVENT_POSTER } from "../lib/january-event";

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the greeting is the first popup only for January 1–7 in Korean time", () => {
  const start = Date.parse(NEW_YEAR_GREETING_STARTS_AT);
  const end = Date.parse(NEW_YEAR_GREETING_ENDS_AT);
  assert.equal(end - start, 7 * 24 * 60 * 60 * 1000);
  assert.equal(isNewYearGreetingActive(new Date(start - 1)), false);
  assert.equal(isNewYearGreetingActive(new Date(start)), true);
  assert.equal(isNewYearGreetingActive(new Date(end - 1)), true);
  assert.equal(isNewYearGreetingActive(new Date(end)), false);
  assert.equal(isNewYearGreetingActive(new Date("invalid")), false);
  assert.equal(isNewYearGreetingActive(new Date("2026-12-31T15:00:00Z")), true);
  assert.equal(isNewYearGreetingActive(new Date("2026-12-31T07:00:00-08:00")), true);
  assert.equal(isNewYearGreetingActive(new Date("2027-01-07T15:00:00Z")), false);
  for (let day = 0; day < 7; day++) assert.equal(isNewYearGreetingActive(new Date(start + day * 86_400_000)), true);
});

test("only the next future boundary is scheduled, including distant and invalid dates", () => {
  const start = Date.parse(NEW_YEAR_GREETING_STARTS_AT);
  const end = Date.parse(NEW_YEAR_GREETING_ENDS_AT);
  assert.equal(nextNewYearGreetingBoundary(new Date("2026-01-01T00:00:00Z")), start);
  assert.equal(nextNewYearGreetingBoundary(new Date(start - 1)), start);
  assert.equal(nextNewYearGreetingBoundary(new Date(start)), end);
  assert.equal(nextNewYearGreetingBoundary(new Date(end - 1)), end);
  assert.equal(nextNewYearGreetingBoundary(new Date(end)), null);
  assert.equal(nextNewYearGreetingBoundary(new Date("invalid")), null);
});

test("client hydration and live date boundaries decide the first stage before offers mount", () => {
  const home = read("components/HomePopups.tsx");
  assert.match(home, /useState<HomePopupStage>\("pending"\)/);
  assert.match(home, /current === "pending" \|\| becameActive/);
  assert.match(home, /active \? "greeting" : "events"/);
  assert.match(home, /current === "greeting" && !active/);
  assert.match(home, /nextNewYearGreetingBoundary\(now\)/);
  assert.match(home, /2_147_483_647/);
  assert.match(home, /window\.addEventListener\("focus", recheck\)/);
  assert.match(home, /document\.addEventListener\("visibilitychange", recheck\)/);
  assert.match(home, /window\.removeEventListener\("focus", recheck\)/);
  assert.match(home, /document\.removeEventListener\("visibilitychange", recheck\)/);
  assert.match(home, /clearTimeout\(timer\)/);
  assert.match(home, /stage === "pending" \|\| stage === "done"\) return null/);
  assert.ok(home.indexOf('stage === "greeting"') < home.indexOf("return <EventTabsPopup"));
  assert.match(home, /closeGreeting = useCallback\(\(\) => setStage\("events"\)/);
  assert.match(home, /<EventTabsPopup/);
  assert.doesNotMatch(home, /setInterval|searchParams|localStorage|NEXT_PUBLIC/);
});

test("the greeting is retained as a private draft without changing the January offer", () => {
  const seed = getNewYearGreetingSeed();
  const rows = JSON.parse(read("prisma/current-events.json"));
  assert.deepEqual(rows.find((row: { slug: string }) => row.slug === NEW_YEAR_GREETING_MANAGED_SLUG), seed);
  assert.equal(seed.templateData, null);
  assert.equal(seed.photoUrl, "");
  assert.notEqual(NEW_YEAR_GREETING_POSTER, JANUARY_EVENT_POSTER);
  assert.equal(existsSync(new URL(`../public${NEW_YEAR_GREETING_POSTER}`, import.meta.url)), true);
  assert.equal(seed.published, false);
  assert.equal(getJanuaryEventSeed().published, true);
  assert.ok(seed.translations.length === 3);
  for (const locale of ["en", "ja", "zh"]) assert.doesNotMatch(JSON.stringify(newYearGreetingCopy(locale)), /[가-힣]/);
  assert.match(read("lib/managed-events.ts"), /templateData: \{ not: null \}/);
  const workflow = read(".github/workflows/deploy.yml");
  assert.match(workflow, /Verify event seeds against the generated production client/);
});

test("all localized public event boards omit the standalone greeting and retain the blue offer", () => {
  const board = read("app/[locale]/(site)/community/events/page.tsx");
  assert.doesNotMatch(board, /NEW_YEAR_GREETING|newYearGreetingCopy|new-year-greeting/);
  assert.match(board, /slug: JANUARY_EVENT_SLUG/);
  assert.match(board, /JANUARY_EVENT_POSTER_SIZE/);
});

test("the offers-to-calendar sequence and shared today-dismiss preferences remain unchanged", () => {
  const home = read("components/HomePopups.tsx");
  assert.match(home, /isJanuaryNoticeActive\(\) \? "january"/);
  assert.match(home, /variant="january"/);
  assert.match(home, /variant="december"/);
  const popup = read("components/NewYearGreetingPopup.tsx");
  assert.match(popup, /isHiddenToday\(NEW_YEAR_GREETING_POPUP_ID\)/);
  assert.match(popup, /hideAllToday\(\)/);
  assert.doesNotMatch(popup, /localStorage|fetch\(|ImageEventPopup/);
});

test("the supplied greeting remains a full-frame lossless image with localized accessible copy", async () => {
  const image = readFileSync(new URL(`../public${NEW_YEAR_GREETING_POSTER}`, import.meta.url));
  const metadata = await sharp(image).metadata();
  assert.equal(metadata.format, "webp");
  assert.equal(metadata.width, NEW_YEAR_GREETING_POSTER_SIZE.width);
  assert.equal(metadata.height, NEW_YEAR_GREETING_POSTER_SIZE.height);
  assert.equal(metadata.exif, undefined);
  assert.ok(image.length < 600_000);
  assert.equal(createHash("sha256").update(image).digest("hex"), "f6215ef4c3a3833525eb6332d01c29ed6e4feb046e4fd14ac4b4cc8212e3ed99");
  const source = read("components/NewYearGreetingPopup.tsx");
  assert.match(source, /unoptimized loading="eager"/);
  assert.match(source, /h-auto w-full object-contain/);
  assert.match(source, /100svh - 72px/);
  assert.equal((source.match(/min-h-11/g) ?? []).length, 2);
  assert.match(source, /role="dialog" aria-modal="true"/);
  assert.match(source, /newYearGreetingCopy\(locale\)/);
  assert.match(source, /copy\.body\.map/);
  assert.match(source, /event.key === "Escape"/);
  assert.match(source, /event.key !== "Tab"/);
  assert.match(source, /previousOverflow/);
  assert.match(source, /previousFocus\.focus/);
  const prepare = read("scripts/prepare-new-year-greeting.mjs");
  assert.match(prepare, /lossless: true/);
  assert.doesNotMatch(prepare, /\.resize\(|\.extract\(/);
});
