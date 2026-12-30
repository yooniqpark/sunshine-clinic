import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import {
  normalizeEventTemplateData,
  type EventLocalizedText,
  type EventTemplateLocale,
} from "@yooniqpark/clinic-core/lib/event-template";
import type { PopupEvent } from "../lib/event-popup";
import * as january from "../lib/january-event";

const locales = ["ko", "en", "ja", "zh"] as const;
const tab = "#f7efda", tabText = "#382f26";

function fixture(slug: string, accent: string) {
  const seed = structuredClone(january.getJanuaryEventSeed());
  const document = normalizeEventTemplateData(seed.templateData);
  document.theme.accent = accent;
  document.sections[0].rows[0].originalPrice = "199만원";
  document.sections[0].rows[0].eventPrice = "105만원";
  for (const locale of locales) {
    document.sections[0].rows[0].name[locale] = `${locale} administrator offer`;
    document.sections[0].rows[0].description[locale] = `${locale} retained dose and sessions`;
  }
  return { ...seed, id: slug, slug, createdAt: new Date("2026-12-28T00:00:00.000Z"), templateData: JSON.stringify(document) };
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/** Execute the real managed projector with a read-only, in-memory Prisma boundary. */
function projection(records: ReturnType<typeof fixture>[]) {
  const queries: unknown[] = [];
  const stubs: Record<string, unknown> = {
    "server-only": {},
    "@yooniqpark/clinic-core/lib/prisma": {
      prisma: { event: { findMany: async (query: unknown) => { queries.push(query); return records; } } },
    },
    "@yooniqpark/clinic-core/lib/event-template": { normalizeEventTemplateData },
    "./january-event": january,
    "./winter-notices": { EXAM_WINTER_POSTER: "/fixtures/exam.webp", getExamWinterCover: () => ({}) },
    "./december-event": { DECEMBER_LIFTING_LABEL: {} },
  };
  const source = readFileSync(new URL("../lib/managed-events.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText;
  const compiledModule: { exports: { getManagedPopupEvents?: (locale: string) => Promise<PopupEvent[]> } } = { exports: {} };
  new Function("require", "exports", "module", compiled)(
    (name: string) => {
      if (!Object.hasOwn(stubs, name)) throw new Error(`Unexpected managed-event import: ${name}`);
      return stubs[name];
    },
    compiledModule.exports,
    compiledModule,
  );
  assert.equal(typeof compiledModule.exports.getManagedPopupEvents, "function");
  return { run: compiledModule.exports.getManagedPopupEvents!, queries };
}

function categoriesFrom(record: ReturnType<typeof fixture>, locale: EventTemplateLocale) {
  const document = normalizeEventTemplateData(record.templateData, { background: record.bgColor, body: record.body });
  const text = (value: EventLocalizedText) => value[locale]?.trim() || value.ko;
  return document.sections.map(section => ({
    slug: section.id,
    name: text(section.menuLabel),
    kicker: text(section.kicker),
    copy: text(section.description),
    columns: section.layout === "matrix" ? section.columns.map(text) : undefined,
    rows: section.rows.map(row => ({
      name: text(row.name),
      desc: text(row.description) || undefined,
      original: row.originalPrice || undefined,
      event: row.eventPrice || undefined,
      prices: section.layout === "matrix" ? row.prices : undefined,
    })),
  }));
}

test("January fallback tabs use the approved beige surface and dark text in all four locales", () => {
  for (const locale of locales) {
    const event = january.getJanuaryEvent(locale);
    assert.equal(event.theme.tab, tab, locale);
    assert.equal(event.theme.tabText, tabText, locale);
    assert.equal(event.theme.catBg, tab, locale);
    assert.equal(event.theme.catText, tabText, locale);
  }
});

test("the real managed projection changes only January tab colors despite a customized stored accent", async () => {
  const januaryRecord = fixture(january.JANUARY_MANAGED_SLUG, "#123456");
  const controlRecord = { ...structuredClone(januaryRecord), id: "unrelated-control", slug: "unrelated-control" };
  const otherRecord = fixture(`${january.JANUARY_MANAGED_SLUG}-custom`, "#8a4422");
  const records = [januaryRecord, controlRecord, otherRecord];
  const before = structuredClone(records);
  deepFreeze(records);
  const { run, queries } = projection(records);

  for (const locale of locales) {
    const [event, control, other] = await run(locale);
    assert.equal(event.id, january.JANUARY_MANAGED_SLUG);
    assert.equal(event.theme.tab, tab, locale);
    assert.equal(event.theme.tabText, tabText, locale);
    assert.equal(event.theme.catBg, tab, locale);
    assert.equal(event.theme.catText, tabText, locale);
    for (const key of Object.keys(control.theme) as (keyof typeof control.theme)[]) {
      if (!["tab", "tabText", "catBg", "catText"].includes(key)) assert.equal(event.theme[key], control.theme[key], `${locale}: unchanged ${key}`);
    }
    assert.equal(event.theme.accent, "#123456");
    assert.equal(event.theme.price, "#123456");
    assert.equal(event.theme.catOnBg, "#123456");
    assert.equal(event.theme.catOnText, "#ffffff");
    assert.equal(control.theme.tab, "#123456");
    assert.equal(control.theme.tabText, "#ffffff");
    assert.equal(other.theme.tab, "#8a4422");
    assert.equal(other.theme.tabText, "#ffffff");
    for (const [index, actual] of [event, control, other].entries()) {
      assert.deepEqual(actual.categories, categoriesFrom(records[index], locale), `${locale}: preserve every section and row value`);
      assert.equal(actual.period, records[index].period);
      assert.equal(actual.poster, records[index].photoUrl);
    }
    assert.equal(event.categories[0].rows[0].original, "199만원");
    assert.equal(event.categories[0].rows[0].event, "105만원");
    assert.deepEqual(records, before, "Projection must not mutate stored event data");
  }
  assert.equal(queries.length, locales.length, "Only the mocked read boundary is used");
});
