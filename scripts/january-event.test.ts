import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";
import { normalizeEventTemplateData } from "@yooniqpark/clinic-core/lib/event-template";
import {
  getJanuaryEvent, getJanuaryEventDraft, getJanuaryEventSeed, JANUARY_ANNOUNCE_AT,
  JANUARY_EVENT_LOCALES, JANUARY_EVENT_POSTER, JANUARY_EVENT_POSTER_SIZE, JANUARY_EVENT_SLUG, JANUARY_EXPIRES_AT, JANUARY_MANAGED_SLUG,
} from "../lib/january-event";
import { NEW_YEAR_GREETING_POSTER } from "../lib/new-year-greeting";
import { JANUARY_CLOSED_DAYS, januaryNoticeCopy } from "../lib/january-notice";
import { eventPeriodStatus, koreanCalendarDate } from "../lib/event-period";
import { formatPrice, localizeEvent } from "../lib/event-popup-i18n";

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const seedRows = JSON.parse(read("prisma/current-events.json"));

test("January matches all eleven supplied offers and only the nine supplied normal prices", () => {
  const event = getJanuaryEvent("ko");
  assert.deepEqual(event.categories.map(category => category.rows.length), [4, 1, 1, 1, 1, 1, 1, 1]);
  const rows = event.categories.flatMap(category => category.rows);
  assert.deepEqual(rows.map(row => row.event), ["100만원", "140만원", "200만원", "35만원", "29만원", "49만원", "49만원", "45만원", "3만원", "80만원", "60만원"]);
  assert.deepEqual(rows.map(row => row.original), ["155만원", "195만원", "255만원", "94만원", "40만원", "80만원", "90만원", "115만원", "5만원", undefined, undefined]);
  assert.deepEqual(rows.slice(0, 4).map(row => row.name), ["울쎄라피 프라임 300샷", "울쎄라피 프라임 400샷", "울쎄라 600샷", "슈링크 600샷 + 리쥬란 HB 2cc"]);
  assert.ok(rows.slice(0, 3).every(row => row.desc === "커스텀 스킨보톡스 + 리쥬란 HB 2cc"));
  assert.equal(rows[4].desc, "1cc 기준");
  assert.deepEqual(rows.slice(6).map(row => row.desc), ["3회", "5회", "1회", "5회", "5회"]);
  assert.match(rows[10].name, /스타워커 및 클라리티 II/);
  assert.doesNotMatch(JSON.stringify(event), /써마지|수면마취/);
});

test("four locales share row identities, doses and prices without Korean prose fallback", () => {
  const source = getJanuaryEvent("ko");
  for (const locale of JANUARY_EVENT_LOCALES) {
    const event = getJanuaryEvent(locale);
    assert.deepEqual(event.categories.map(section => section.slug), source.categories.map(section => section.slug));
    assert.deepEqual(event.categories.flatMap(section => section.rows.map(row => [row.original, row.event])), source.categories.flatMap(section => section.rows.map(row => [row.original, row.event])));
    assert.equal(event.closingCopy, "");
    const localized = localizeEvent(event, locale);
    assert.equal(JSON.stringify(localized.categories), JSON.stringify(event.categories));
    assert.equal(localized.posterOverlay, undefined);
    assert.equal(localized.posterFit, "contain");
    if (locale !== "ko") {
      const prose = [event.title, event.subtitle, event.posterAlt, event.ctaLabel, event.vatNote, event.posterOverlay,
        event.categories.map(section => [section.name, section.copy, section.rows.map(row => [row.name, row.desc])])];
      assert.doesNotMatch(JSON.stringify(prose), /[가-힣]/);
    }
    assert.ok(formatPrice("140만원", locale).num.length > 0);
  }
});

test("the admin seed and public price table derive from the same localized template", () => {
  const seed = getJanuaryEventSeed();
  const matches = seedRows.filter((row: { slug: string }) => row.slug === JANUARY_MANAGED_SLUG);
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0], seed);
  assert.equal(getJanuaryEventDraft().published, false);
  assert.equal(seed.published, true);
  assert.equal(seed.photoUrl, JANUARY_EVENT_POSTER);
  assert.equal(seed.translations.length, 3);
  const document = normalizeEventTemplateData(seed.templateData);
  assert.equal(document.sections.length, 8);
  for (const locale of JANUARY_EVENT_LOCALES) {
    const event = getJanuaryEvent(locale);
    assert.deepEqual(document.sections.flatMap(section => section.rows.map(row => [row.name[locale], row.description[locale], row.originalPrice, row.eventPrice])),
      event.categories.flatMap(section => section.rows.map(row => [row.name, row.desc ?? "", row.original ?? "", row.event])));
    assert.equal(document.vatNote[locale], event.vatNote);
  }
  assert.ok(seedRows.some((row: { slug: string }) => row.slug === "managed-december-winter-2026"));
});

test("advance publication cannot change the January-only promotional terms or Seoul expiry", () => {
  const seed = getJanuaryEventSeed();
  assert.equal(seed.startsAt, JANUARY_ANNOUNCE_AT);
  assert.equal(seed.endsAt, JANUARY_EXPIRES_AT);
  assert.equal(koreanCalendarDate(new Date(seed.startsAt)), "2026-12-28");
  assert.equal(koreanCalendarDate(new Date(seed.endsAt)), "2027-01-31");
  assert.equal(koreanCalendarDate(new Date(new Date(seed.endsAt).getTime() + 1)), "2027-02-01");
  assert.equal(eventPeriodStatus(JANUARY_EVENT_SLUG, "2026-12-28").status, "upcoming");
  assert.equal(eventPeriodStatus(JANUARY_EVENT_SLUG, "2027-01-01").status, "ongoing");
  assert.equal(eventPeriodStatus(JANUARY_EVENT_SLUG, "2027-01-31").status, "ongoing");
  assert.equal(eventPeriodStatus(JANUARY_EVENT_SLUG, "2027-02-01").status, "ended");
  assert.equal(eventPeriodStatus("january-hours-2027", "2027-01-01").status, "notice");
  assert.equal(seed.period, "2027.01.01 – 01.31");
});

test("schedule copies reach both the event board and the existing chatbot notice source", () => {
  for (const locale of JANUARY_EVENT_LOCALES) {
    const messages = JSON.parse(read(`messages/${locale}.json`));
    const copy = januaryNoticeCopy(locale);
    for (const section of ["events", "notices"]) {
      const entries = messages.v2[section].items.filter((row: { slug: string }) => row.slug === "january-hours-2027");
      assert.equal(entries.length, 1);
      assert.equal(entries[0].title, copy.title);
      assert.equal(entries[0].excerpt, copy.closedSummary);
      for (const day of JANUARY_CLOSED_DAYS) assert.ok(entries[0].body.join(" ").includes(`2027.01.${String(day).padStart(2, "0")}`));
      assert.ok(entries[0].body.join(" ").includes("10:00 – 20:00"));
      assert.ok(entries[0].body.join(" ").includes("10:00 – 16:00"));
      if (locale !== "ko") assert.doesNotMatch(JSON.stringify(entries[0]), /[가-힣]/);
    }
  }
});

test("the approved blue poster preserves its complete native frame without duplicate text", async () => {
  assert.notEqual(JANUARY_EVENT_POSTER, NEW_YEAR_GREETING_POSTER);
  const bytes = readFileSync(new URL(`../public${JANUARY_EVENT_POSTER}`, import.meta.url));
  assert.equal(existsSync(new URL(`../public${NEW_YEAR_GREETING_POSTER}`, import.meta.url)), false);
  const metadata = await sharp(bytes).metadata();
  assert.equal(metadata.format, "webp");
  assert.equal(metadata.width, JANUARY_EVENT_POSTER_SIZE.width);
  assert.equal(metadata.height, JANUARY_EVENT_POSTER_SIZE.height);
  assert.equal(metadata.exif, undefined);
  assert.ok(bytes.length < 350_000);
  assert.ok(Math.abs(metadata.width! / metadata.height! - 410 / 660) < 0.001, "The supplied poster matches the desktop frame without cropping");
  assert.equal(getJanuaryEvent("ko").posterOverlay, undefined);
  assert.equal(getJanuaryEvent("ko").posterFit, "contain");
  assert.doesNotMatch(read("components/EventTabsPopup.tsx"), /data-january-artwork-pending/);
  assert.doesNotMatch(read("app/[locale]/(site)/community/events/EventsBoard.tsx"), /data-january-artwork-pending/);
});

test("new artwork, compact eight-category controls and January schedule are wired without replacing history", () => {
  const popup = read("components/EventTabsPopup.tsx");
  assert.doesNotMatch(popup, /JanuaryEventCover/);
  assert.match(popup, /ev\.posterFit === "contain"/);
  assert.ok(popup.includes("lg:max-h-[calc(100svh-4rem)]"), "Short desktop windows retain the popup controls");
  assert.ok(popup.includes("lg:h-full lg:cursor-default"), "The poster follows the available popup height");
  assert.match(popup, /ev\.categories\.length > 6 \? 4 : ev\.categories\.length/);
  assert.match(popup, /events\.length > 3 \? "grid grid-cols-4/);
  const managed = read("lib/managed-events.ts");
  assert.match(managed, /event\.slug === JANUARY_MANAGED_SLUG && event\.photoUrl === JANUARY_EVENT_POSTER/);
  const board = read("app/[locale]/(site)/community/events/EventsBoard.tsx");
  assert.doesNotMatch(board, /JanuaryEventCover/);
  assert.match(board, /getJanuaryEvent\(locale\)/);
  assert.match(board, /<JanuaryHoursDetail\s*\/>/);
  assert.match(board, /<DecemberHoursDetail\s*\/>/);
  assert.match(board, /<EventPriceSheet event=\{priceEvent\}/);
  const home = read("components/HomePopups.tsx");
  assert.match(home, /isJanuaryNoticeActive\(\) \? "january" : isDecemberNoticeActive\(\)/);
  assert.match(home, /january-hours-2027-v1/);
  const seed = read("scripts/seed-current-events.mjs");
  assert.match(seed, /source\.filter\(row => row.slug === args\[1\]\)/);
  assert.match(seed, /if \(exists\)/);
  assert.doesNotMatch(seed, /\.event\.(?:update|delete|upsert)/);
});
