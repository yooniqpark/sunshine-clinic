import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { normalizeEventTemplateData } from "@yooniqpark/clinic-core/lib/event-template";
import { getDecemberEvent, getDecemberEventDraft } from "../lib/december-event";

test("December uses the existing event data contract and all 13 supplied prices", () => {
  const event = getDecemberEvent("ko");
  assert.deepEqual(event.categories.map(section => section.rows.length), [6, 3, 4]);
  assert.deepEqual(event.categories.flatMap(section => section.rows.map(row => row.event)),
    ["100만원", "140만원", "190만원", "290만원", "300만원", "25만원", "49만원", "59만원", "19만원", "15만원", "15만원", "15만원", "15만원"]);
  assert.ok(event.categories[0].rows.every(row => !row.original));
  assert.deepEqual(event.categories[1].rows.map(row => row.original), ["80만원", "90만원", "45만원"]);
  assert.ok(event.categories[2].rows.every(row => row.desc === "1cc" && row.original === "30만원"));
  assert.equal(event.poster, "/events/winter-blue-hat-white-scarf-v2.webp");
  assert.equal(event.posterOverlay?.label, "LIFTING EVENT");
  assert.equal(event.posterOverlay?.sub, "");
});

test("The admin import remains an unpublished draft with unconfirmed VAT and dates", () => {
  const draft = getDecemberEventDraft();
  assert.equal(draft.published, false);
  assert.equal("startsAt" in draft, false);
  assert.equal("endsAt" in draft, false);
  const normalized = normalizeEventTemplateData(draft.templateData);
  assert.equal(normalized.sections.length, 3);
  assert.equal(normalized.sections.flatMap(section => section.rows).length, 13);
  assert.equal(normalized.vatNote.ko, "");
  assert.equal(draft.translations.create.length, 3);
});

test("The approved release seed publishes the selected image without inventing VAT", () => {
  const rows = JSON.parse(readFileSync(new URL("../prisma/current-events.json", import.meta.url), "utf8"));
  const seed = rows.find((row: { slug: string }) => row.slug === "managed-december-winter-2026");
  const draft = getDecemberEventDraft();
  assert.equal(rows.filter((row: { slug: string }) => row.slug === seed.slug).length, 1);
  assert.equal(seed.photoUrl, draft.photoUrl);
  assert.equal(seed.templateData, draft.templateData);
  assert.equal(seed.published, true);
  assert.equal(seed.endsAt, "2026-12-31T14:59:59.999Z");
  assert.equal(normalizeEventTemplateData(seed.templateData).vatNote.ko, "");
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
      ...event.categories.flatMap(section => [section.name, section.copy, ...section.rows.map(row => row.name)])].join(" ");
    assert.doesNotMatch(prose, /[가-힣]/);
  }
});
