import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { normalizeEventTemplateData } from "@yooniqpark/clinic-core/lib/event-template";
import { getDecemberEvent, getDecemberEventDraft } from "../lib/december-event";
import { buildDecemberSupplement } from "./release-december-supplement.mjs";

test("December preserves the original 13 offers and appends all seven supplied offers", () => {
  const event = getDecemberEvent("ko");
  assert.deepEqual(event.categories.map(section => section.rows.length), [6, 3, 4, 3, 4]);
  assert.deepEqual(event.categories.flatMap(section => section.rows.map(row => row.event)),
    ["100만원", "140만원", "190만원", "290만원", "300만원", "25만원", "49만원", "59만원", "19만원", "15만원", "15만원", "15만원", "15만원", "80만원", "60만원", "150만원", "40만원", "15만원", "20만원", "20만원"]);
  assert.ok(event.categories[0].rows.every(row => !row.original));
  assert.deepEqual(event.categories[1].rows.map(row => row.original), ["80만원", "90만원", "45만원"]);
  assert.ok(event.categories[2].rows.every(row => row.desc === "1cc" && row.original === "30만원"));
  assert.equal(event.poster, "/events/winter-blue-hat-white-scarf-v2.webp");
  assert.equal(event.posterOverlay?.label, "LIFTING EVENT");
  assert.equal(event.posterOverlay?.sub, "");
});

test("The admin draft retains period and VAT without the removed closing box", () => {
  const draft = getDecemberEventDraft();
  assert.equal(draft.published, false);
  assert.equal("startsAt" in draft, false);
  assert.equal("endsAt" in draft, false);
  const normalized = normalizeEventTemplateData(draft.templateData);
  assert.equal(normalized.sections.length, 5);
  assert.equal(normalized.sections.flatMap(section => section.rows).length, 20);
  assert.equal(normalized.vatNote.ko, "부가세(VAT) 별도");
  assert.equal(draft.period, "2026.12.01 – 12.31");
  assert.equal(draft.body, "");
  for (const locale of ["ko", "en", "ja", "zh"]) {
    assert.equal(getDecemberEvent(locale).closingCopy, "");
    assert.equal(normalized.closingCopy[locale as keyof typeof normalized.closingCopy], "");
  }
  assert.ok(draft.translations.create.every(translation => translation.body === ""));
  assert.equal(draft.translations.create.length, 3);
});

test("The release seed matches the complete approved offers and VAT", () => {
  const rows = JSON.parse(readFileSync(new URL("../prisma/current-events.json", import.meta.url), "utf8"));
  const seed = rows.find((row: { slug: string }) => row.slug === "managed-december-winter-2026");
  const draft = getDecemberEventDraft();
  assert.equal(rows.filter((row: { slug: string }) => row.slug === seed.slug).length, 1);
  assert.equal(seed.photoUrl, draft.photoUrl);
  assert.equal(seed.templateData, draft.templateData);
  assert.equal(seed.published, true);
  assert.equal(seed.endsAt, "2026-12-31T14:59:59.999Z");
  assert.equal(normalizeEventTemplateData(seed.templateData).vatNote.ko, "부가세(VAT) 별도");
});

test("Bright & Clear session counts and one-year hair-removal terms match the supplied sheet", () => {
  const event = getDecemberEvent("ko");
  const bright = event.categories[3];
  assert.deepEqual(bright.rows.map(row => row.name), ["홍조 집중 패키지", "색소 집중 패키지", "트리플 레이저 패키지"]);
  assert.match(bright.rows[0].desc!, /브이빔 \+ GA 필링 \+ LDM 수분 관리 · 5회/);
  assert.match(bright.rows[1].desc!, /토닝 레이저 \+ 미백 필링 \+ LDM 수분 관리 · 5회/);
  assert.match(bright.rows[2].desc!, /토닝레이저 2가지.*이온자임 \/ LDM 관리 · 10회/);
  const hair = event.categories[4];
  assert.deepEqual(hair.rows.map(row => row.name), ["얼굴 전체", "인중", "인중 + 앞턱", "겨드랑이"]);
  assert.ok(hair.rows.every(row => row.desc === "1년 무제한" && !row.original));
  assert.ok(bright.rows.every(row => !row.original));
});

test("The stored-content supplement is guarded, repeatable and preserves the original offers", () => {
  const rows = JSON.parse(readFileSync(new URL("../prisma/current-events.json", import.meta.url), "utf8"));
  const source = rows.find((row: { slug: string }) => row.slug === "managed-december-winter-2026");
  const document = JSON.parse(source.templateData);
  document.sections = document.sections.slice(0, 3);
  const current = { templateData: JSON.stringify(document) };
  const patch = buildDecemberSupplement(current, source);
  assert.deepEqual(Object.keys(patch).sort(), ["body", "period", "templateData"]);
  assert.deepEqual(buildDecemberSupplement(patch, source), patch);
  assert.deepEqual(JSON.parse(patch.templateData).sections.slice(0, 3), document.sections);
  document.sections[0].rows[0].eventPrice = "1만원";
  assert.throws(() => buildDecemberSupplement({ templateData: JSON.stringify(document) }, source), /customized/);
  const customized = JSON.parse(patch.templateData);
  customized.sections[4].rows[0].eventPrice = "1만원";
  assert.throws(() => buildDecemberSupplement({ templateData: JSON.stringify(customized) }, source), /customized/);
});

test("All four languages retain the image and prices without leaking Korean prose", () => {
  const reference = getDecemberEvent("ko");
  for (const locale of ["en", "ja", "zh"]) {
    const event = getDecemberEvent(locale);
    assert.equal(event.poster, reference.poster);
    assert.deepEqual(event.categories.flatMap(section => section.rows.map(row => row.event)),
      reference.categories.flatMap(section => section.rows.map(row => row.event)));
    assert.ok(event.posterOverlay?.label);
    assert.equal(event.posterOverlay?.sub, "");
    const prose = [event.title, event.subtitle, event.closingCopy, event.posterAlt, event.posterOverlay?.label,
      ...event.categories.flatMap(section => [section.name, section.copy, ...section.rows.flatMap(row => [row.name, row.desc ?? ""])])].join(" ");
    assert.doesNotMatch(prose, /[가-힣]/);
  }
});
