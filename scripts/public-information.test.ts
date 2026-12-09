import test from "node:test";
import assert from "node:assert/strict";
import { koreanCalendarDate, eventPeriodStatus } from "../lib/event-period";
import { getPublicInformation } from "../lib/public-information";

test("confirmed promotion dates are inclusive and distinguish upcoming, current and ended periods", () => {
  for (const [slug, before, first, last, after] of [
    ["november-2026", "2026-10-31", "2026-11-01", "2026-11-30", "2026-12-01"],
    ["september-2026", "2026-08-31", "2026-09-01", "2026-09-30", "2026-10-01"],
    ["grand-open-2026-07", "2026-07-12", "2026-07-13", "2026-08-30", "2026-08-31"],
    ["december-winter-2026", "2026-11-30", "2026-12-01", "2026-12-31", "2027-01-01"],
  ]) {
    assert.equal(eventPeriodStatus(slug, before).status, "upcoming");
    assert.equal(eventPeriodStatus(slug, first).status, "ongoing");
    assert.equal(eventPeriodStatus(slug, last).status, "ongoing");
    assert.equal(eventPeriodStatus(slug, after).status, "ended");
  }
});

test("8 December distinguishes current December from the three ended promotions", () => {
  assert.equal(eventPeriodStatus("december-winter-2026", "2026-12-08").status, "ongoing");
  for (const slug of ["november-2026", "september-2026", "grand-open-2026-07"]) {
    assert.equal(eventPeriodStatus(slug, "2026-12-08").status, "ended");
  }
});

test("a publication date never becomes an invented expiry and the first-visit listing remains open ended", () => {
  for (const date of ["2026-12-08", "2027-01-01"]) {
    assert.deepEqual(eventPeriodStatus("exam-2026", date), { status: "inquire" });
    assert.deepEqual(eventPeriodStatus("unknown-event", date), { status: "inquire" });
    assert.deepEqual(eventPeriodStatus("first-visit-2026", date), { status: "always" });
    assert.deepEqual(eventPeriodStatus("december-hours-2026", date), { status: "notice" });
  }
});

test("the server Korean calendar date changes at Seoul midnight, independent of client timezone", () => {
  const before = koreanCalendarDate(new Date("2026-11-30T14:59:59.999Z"));
  const after = koreanCalendarDate(new Date("2026-11-30T15:00:00.000Z"));
  assert.equal(before, "2026-11-30");assert.equal(after, "2026-12-01");
  assert.equal(eventPeriodStatus("november-2026", before).status, "ongoing");
  assert.equal(eventPeriodStatus("november-2026", after).status, "ended");
  assert.throws(() => eventPeriodStatus("november-2026", "not-a-date"));
});

test("all four locales provide inquiry and period labels without Korean or legal-policy fallback", () => {
  for (const locale of ["ko", "en", "ja", "zh"]) {
    const copy = getPublicInformation(locale);
    for (const value of Object.values(copy).flatMap(value => typeof value === "string" ? [value] : Object.values(value))) {
      assert.ok(value.trim());
      if (locale !== "ko") assert.doesNotMatch(value, /[가-힣]/);
    }
    assert.deepEqual(Object.keys(copy.eventStatus).sort(), ["always", "ended", "inquire", "notice", "ongoing", "upcoming"]);
    assert.ok(copy.privacyTitle);assert.ok(copy.correctionBody);assert.ok(copy.endedNotice);
  }
  assert.throws(() => getPublicInformation("unsupported"));
});
