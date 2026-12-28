import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import {
  getNewYearGreetingSeed,
  NEW_YEAR_GREETING_MANAGED_SLUG, NEW_YEAR_GREETING_POSTER, newYearGreetingCopy,
} from "../lib/new-year-greeting";
import { getJanuaryEventSeed, JANUARY_EVENT_POSTER } from "../lib/january-event";

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the withdrawn greeting is not mounted and offers are the first popup", () => {
  const home = read("components/HomePopups.tsx");
  assert.doesNotMatch(home, /greeting|Greeting|new-year-greeting/);
  assert.match(home, /useState<[^>]+>\("events"\)/);
  assert.match(home, /<EventTabsPopup/);
  assert.equal(existsSync(new URL("../components/NewYearGreetingPopup.tsx", import.meta.url)), false);
});

test("the greeting is retained as a private draft without changing the January offer", () => {
  const seed = getNewYearGreetingSeed();
  const rows = JSON.parse(read("prisma/current-events.json"));
  assert.deepEqual(rows.find((row: { slug: string }) => row.slug === NEW_YEAR_GREETING_MANAGED_SLUG), seed);
  assert.equal(seed.templateData, null);
  assert.equal(seed.photoUrl, "");
  assert.notEqual(NEW_YEAR_GREETING_POSTER, JANUARY_EVENT_POSTER);
  assert.equal(existsSync(new URL(`../public${NEW_YEAR_GREETING_POSTER}`, import.meta.url)), false);
  assert.equal(seed.published, false);
  assert.equal(getJanuaryEventSeed().published, true);
  assert.ok(seed.translations.length === 3);
  for (const locale of ["en", "ja", "zh"]) assert.doesNotMatch(JSON.stringify(newYearGreetingCopy(locale)), /[가-힣]/);
  assert.match(read("lib/managed-events.ts"), /templateData: \{ not: null \}/);
  const workflow = read(".github/workflows/deploy.yml");
  assert.match(workflow, /Verify event seeds against the generated production client/);
});

test("all localized public event boards omit the greeting and retain the yellow offer", () => {
  const board = read("app/[locale]/(site)/community/events/page.tsx");
  assert.doesNotMatch(board, /NEW_YEAR_GREETING|newYearGreetingCopy|new-year-greeting/);
  assert.match(board, /slug: JANUARY_EVENT_SLUG/);
  assert.match(board, /JANUARY_EVENT_POSTER_SIZE/);
});

test("the offers-to-calendar sequence remains without a greeting stage", () => {
  const home = read("components/HomePopups.tsx");
  assert.doesNotMatch(home, /initialHomePopupStage|closeGreeting/);
  assert.match(home, /isJanuaryNoticeActive\(\) \? "january"/);
  assert.match(home, /variant="january"/);
  assert.match(home, /variant="december"/);
});
