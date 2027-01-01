import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { normalizeEventTemplateData } from "@yooniqpark/clinic-core/lib/event-template";
import { POPUP_EVENTS } from "../lib/event-popup";
import { localizeEvent } from "../lib/event-popup-i18n";
import { buildExamWinterUpdate } from "../lib/exam-winter-update";
import { buildExamPosterUpdate } from "./release-exam-poster.mjs";
import {
  DECEMBER_CLOSED_DAYS, DECEMBER_SATURDAY_HOURS, DECEMBER_WEEKDAY_HOURS,
  EXAM_WINTER_EXCLUSIONS, EXAM_WINTER_POSTER, WINTER_NOTICE_LOCALES,
  decemberNoticeCopy, getDecemberCalendar, getExamWinterContent, isDecemberNoticeActive,
} from "../lib/winter-notices";

const seed = JSON.parse(readFileSync(new URL("../prisma/current-events.json", import.meta.url), "utf8"))
  .find((row: { slug: string }) => row.slug === "managed-exam-special");

test("Archived exam content and all four exclusions remain intact without public publication", () => {
  const event = POPUP_EVENTS.find(item => item.id === "exam-special")!;
  assert.equal(event.showInPopup, false);
  assert.equal(seed.published, false);
  assert.equal(event.poster, EXAM_WINTER_POSTER);
  assert.equal(event.posterFit, "cover");
  assert.ok(event.posterOverlay);
  assert.deepEqual(event.posterOverlay.titleLines, ["수고한 너를 위한", "선샤인 수능 Event"]);
  assert.deepEqual(event.categories[0].rows.map(row => row.event), ["10%", "20%"]);
  assert.equal(event.closingCopy, EXAM_WINTER_EXCLUSIONS);
  assert.equal(seed.body, EXAM_WINTER_EXCLUSIONS);
  assert.equal(seed.photoUrl, EXAM_WINTER_POSTER);
  for (const locale of WINTER_NOTICE_LOCALES) {
    const localized = localizeEvent(event, locale);
    const source = getExamWinterContent(locale);
    assert.equal(localized.closingCopy, source.closingCopy);
    assert.equal(localized.poster, EXAM_WINTER_POSTER);
    assert.equal(localized.posterOverlay?.placement, "top");
    assert.equal(localized.posterOverlay?.tone, "ink");
    const messages = JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"));
    const board = messages.v2.events.items.find((row: { slug: string }) => row.slug === "exam-2026");
    assert.equal(board.published, false);
    assert.deepEqual(board.body, [source.subtitle, source.closingCopy]);
    assert.equal(board.images[0].src, EXAM_WINTER_POSTER);
    assert.equal(board.images[0].width, 1122);
    assert.equal(board.images[0].height, 1402);
    if (locale !== "ko") assert.doesNotMatch(JSON.stringify(source), /[가-힣]/);
  }
});

test("The new photo-only exam update is guarded and never resets event content", () => {
  const patch = buildExamPosterUpdate({ ...seed, photoUrl: "/events/exam-special-2026-v4.webp" }, seed);
  assert.deepEqual(patch, { photoUrl: EXAM_WINTER_POSTER });
  assert.deepEqual(buildExamPosterUpdate({ ...seed, photoUrl: "/events/exam-celebration-film-2026-v1.webp" }, seed), patch);
  assert.deepEqual(buildExamPosterUpdate({ ...seed, ...patch }, seed), patch);
  assert.throws(() => buildExamPosterUpdate({ ...seed, photoUrl: "/uploads/custom.webp" }, seed), /customized/);
  assert.throws(() => buildExamPosterUpdate(seed, { ...seed, slug: "other" }), /Unexpected/);
});

test("The scoped exam update is repeatable, rejects changed discounts and never changes visibility or dates", () => {
  const patch = buildExamWinterUpdate(seed);
  assert.deepEqual(buildExamWinterUpdate({ ...seed, ...patch }), patch);
  assert.ok(!["published", "startsAt", "endsAt", "sortIndex", "authorId"].some(key => key in patch));
  const document = normalizeEventTemplateData(seed.templateData);
  document.sections[0].rows[0].eventPrice = "15%";
  assert.throws(() => buildExamWinterUpdate({ templateData: JSON.stringify(document) }), /unexpected custom/);
});

test("December calendar contains all 31 days with the five correct closures", () => {
  const calendar = getDecemberCalendar();
  assert.equal(calendar.indexOf(1), 2);
  assert.equal(calendar.indexOf(25) % 7, 5);
  assert.deepEqual(calendar.filter(day => day !== null), Array.from({ length: 31 }, (_, index) => index + 1));
  assert.deepEqual(DECEMBER_CLOSED_DAYS, [6, 13, 20, 25, 27]);
  assert.equal(DECEMBER_WEEKDAY_HOURS, "10:00 – 20:00");
  assert.equal(DECEMBER_SATURDAY_HOURS, "10:00 – 16:00");
  for (const locale of WINTER_NOTICE_LOCALES) {
    const copy = decemberNoticeCopy(locale);
    assert.equal(copy.weekdaysShort.length, 7);
    if (locale !== "ko") assert.doesNotMatch(JSON.stringify(copy), /[가-힣]/);
  }
});

test("The calendar hides native scrollbars without clipping content on short screens", () => {
  const source = readFileSync(new URL("../components/NoticeEventPopup.tsx", import.meta.url), "utf8");
  const content = source.split("data-notice-content")[1].split(">", 1)[0];
  assert.match(content, /variant === "december"/);
  assert.ok(content.includes("[scrollbar-width:none]"));
  assert.ok(content.includes("[&::-webkit-scrollbar]:hidden"));
  assert.match(content, /overflow-y-auto/);
  assert.doesNotMatch(content, /overflow-hidden/);
});

test("The time-limited notice is visible on November 30 but expires at Korean midnight on January 1", () => {
  assert.equal(isDecemberNoticeActive(new Date("2026-11-29T23:59:59+09:00")), false);
  assert.equal(isDecemberNoticeActive(new Date("2026-11-30T00:00:00+09:00")), true);
  assert.equal(isDecemberNoticeActive(new Date("2026-12-31T23:59:59+09:00")), true);
  assert.equal(isDecemberNoticeActive(new Date("2027-01-01T00:00:00+09:00")), false);
});
