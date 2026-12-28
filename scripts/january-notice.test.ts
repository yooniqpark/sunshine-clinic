import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  JANUARY_CLOSED_DAYS, JANUARY_NOTICE_LOCALES, JANUARY_SATURDAY_HOURS, JANUARY_WEEKDAY_HOURS,
  getJanuaryCalendar, isJanuaryNoticeActive, januaryNoticeCopy,
} from "../lib/january-notice";

test("January 2027 is Sunday-first with Friday 1 and all 31 dates exactly once", () => {
  const calendar = getJanuaryCalendar();
  assert.equal(calendar.length, 42);
  assert.equal(calendar.indexOf(1), 5);
  assert.equal(calendar.indexOf(2), 6);
  assert.equal(calendar.indexOf(31), 35);
  assert.deepEqual(calendar.filter(day => day !== null), Array.from({ length: 31 }, (_, index) => index + 1));
  assert.ok(calendar.slice(0, 5).every(day => day === null));
  assert.ok(calendar.slice(36).every(day => day === null));
});

test("The supplied closure dates cover New Year's Day and every January Sunday only", () => {
  assert.deepEqual(JANUARY_CLOSED_DAYS, [1, 3, 10, 17, 24, 31]);
  const closed = new Set<number>(JANUARY_CLOSED_DAYS);
  for (let day = 1; day <= 31; day++) {
    const sunday = new Date(Date.UTC(2027, 0, day)).getUTCDay() === 0;
    assert.equal(closed.has(day), day === 1 || sunday);
  }
  assert.equal(JANUARY_WEEKDAY_HOURS, "10:00 – 20:00");
  assert.equal(JANUARY_SATURDAY_HOURS, "10:00 – 16:00");
});

test("January notice announces on December 28 and expires at February 1 Korean midnight", () => {
  assert.equal(isJanuaryNoticeActive(new Date("2026-12-27T23:59:59+09:00")), false);
  assert.equal(isJanuaryNoticeActive(new Date("2026-12-28T00:00:00+09:00")), true);
  assert.equal(isJanuaryNoticeActive(new Date("2027-01-31T23:59:59.999+09:00")), true);
  assert.equal(isJanuaryNoticeActive(new Date("2027-02-01T00:00:00+09:00")), false);
  assert.equal(isJanuaryNoticeActive(new Date("invalid")), false);
});

test("January copy is complete and independently translated for all four locales", () => {
  for (const locale of JANUARY_NOTICE_LOCALES) {
    const copy = januaryNoticeCopy(locale);
    assert.equal(copy.weekdaysShort.length, 7);
    assert.ok(Object.values(copy).every(value => typeof value !== "string" || value.trim().length > 0));
    if (locale !== "ko") assert.doesNotMatch(JSON.stringify(copy), /[가-힣]/);
  }
  assert.equal(januaryNoticeCopy("ko").subtitle, "일정 참고하시어 예약 및 내원에 불편 없으시길 바랍니다.");
  assert.deepEqual(januaryNoticeCopy("invalid"), januaryNoticeCopy("ko"));
});

test("January uses a semantic text calendar and an explicit date for each day", () => {
  const source = readFileSync(new URL("../components/JanuaryHoursDetail.tsx", import.meta.url), "utf8");
  assert.match(source, /<table[\s>]/);
  assert.match(source, /<thead>/);
  assert.match(source, /<tbody>/);
  assert.match(source, /scope="col"/);
  assert.match(source, /<time dateTime=\{`2027-01-/);
  assert.match(source, /getJanuaryCalendar\(\)/);
  assert.match(source, /JANUARY_CLOSED_DAYS/);
  assert.doesNotMatch(source, /screenshot|\.png|\.jpe?g|<canvas|<svg/i);
});

test("Both monthly variants retain hidden scrollbars and keyboard/global-dismiss safeguards", () => {
  const source = readFileSync(new URL("../components/NoticeEventPopup.tsx", import.meta.url), "utf8");
  const content = source.split("data-notice-content")[1].split(">", 1)[0];
  assert.match(content, /variant === "december" \|\| variant === "january"/);
  assert.match(content, /overflow-y-auto/);
  assert.ok(content.includes("[scrollbar-width:none]") && content.includes("[&::-webkit-scrollbar]:hidden"));
  assert.match(source, /january: "JAN NOTICE"/);
  assert.match(source, /variant === "january" \? <JanuaryHoursDetail/);
  assert.match(source, /hideAllToday\(\)/);
  assert.match(source, /event.key === "Escape"/);
});
