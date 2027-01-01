import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';
import { ACTIVE_POPUP_EVENTS, POPUP_EVENTS } from '../lib/event-popup.ts';
import { buildExamRetirementPatch, retireExamEvent, RETIRED_EXAM_SLUG } from './retire-exam-event.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const rows = JSON.parse(read('prisma/current-events.json'));
const exam = rows.find(row => row.slug === RETIRED_EXAM_SLUG);

function fixture(current, count = 1) {
  const lookups = [], updates = [];
  return {
    lookups, updates,
    client: { $transaction: callback => callback({ event: {
      findUnique: async args => { lookups.push(args); return current; },
      updateMany: async args => { updates.push(args); return { count }; },
    } }) },
  };
}

test('exam is absent from fallback popup tabs while its archived template and artwork remain', () => {
  assert.equal(POPUP_EVENTS.find(row => row.id === 'exam-special').showInPopup, false);
  assert.ok(!ACTIVE_POPUP_EVENTS.some(row => /exam/.test(row.id)));
  assert.ok(ACTIVE_POPUP_EVENTS.some(row => row.id === 'first-visit'));
  assert.equal(exam.published, false);
  assert.ok(existsSync(new URL('../public' + exam.photoUrl, import.meta.url)));
  assert.equal(JSON.parse(exam.templateData).sections.length, 1);
  assert.deepEqual(JSON.parse(exam.templateData).sections[0].rows.map(row => row.eventPrice), ['10%', '20%']);
  assert.equal(exam.translations.length, 3);
  assert.match(read('scripts/export-current-events.ts'), /published: !\["october-best", "exam-special"\]\.includes\(event\.id\)/);
});

test('all four event boards hide only the exam record and keep other histories and January schedule', () => {
  for (const locale of ['ko', 'en', 'ja', 'zh']) {
    const messages = JSON.parse(read(`messages/${locale}.json`));
    const items = messages.v2.events.items;
    assert.equal(items.filter(row => row.slug === 'exam-2026').length, 1);
    assert.equal(items.find(row => row.slug === 'exam-2026').published, false);
    const visible = items.filter(row => row.published !== false);
    for (const slug of ['first-visit-2026', 'november-2026', 'january-hours-2027']) {
      assert.ok(visible.some(row => row.slug === slug), `${locale}: preserve ${slug}`);
    }
  }
  for (const file of ['app/[locale]/(site)/community/events/page.tsx', 'app/[locale]/(site)/community/events/EventsBoard.tsx']) {
    assert.match(read(file), /published !== false/);
  }
  assert.match(read('lib/managed-events.ts'), /published: true/);
  assert.match(read('lib/clinic-chat-knowledge.server.ts'), /prisma\.event\.findMany\(\{ where: \{ published: true/);
});

test('retirement patch is exact-slug only and preserves every saved content field', () => {
  const current = { ...exam, published: true, body: 'Administrator-edited body', sortIndex: 99 };
  const before = structuredClone(current);
  assert.deepEqual(buildExamRetirementPatch(current), { published: false });
  assert.deepEqual(current, before);
  for (const value of [null, {}, { ...current, slug: 'managed-january-new-year-2027' }, { ...current, published: undefined }]) {
    assert.throws(() => buildExamRetirementPatch(value), /Unexpected exam retirement target/);
  }
});

test('dry-run is read-only, and applying checks ID, slug, publication and modification time', async () => {
  const current = { ...exam, id: 'synthetic-exam', published: true, updatedAt: new Date('2026-12-30T00:00:00Z') };
  const dry = fixture(current);
  assert.deepEqual(await retireExamEvent(dry.client), { slug: RETIRED_EXAM_SLUG, found: true, applied: false, changed: false, contentPreserved: true });
  assert.deepEqual(dry.lookups, [{ where: { slug: RETIRED_EXAM_SLUG } }]);
  assert.equal(dry.updates.length, 0);
  const applied = fixture(current);
  assert.equal((await retireExamEvent(applied.client, true)).changed, true);
  assert.deepEqual(applied.updates, [{
    where: { id: current.id, slug: RETIRED_EXAM_SLUG, published: true, updatedAt: current.updatedAt },
    data: { published: false },
  }]);
  assert.equal(current.published, true, 'Do not mutate a caller-owned object');
});

test('already unpublished and missing events are safe no-ops without deleting or recreating rows', async () => {
  const hidden = fixture(exam);
  assert.equal((await retireExamEvent(hidden.client, true)).changed, false);
  assert.equal(hidden.updates.length, 0);
  const missing = fixture(null);
  assert.deepEqual(await retireExamEvent(missing.client, true), { slug: RETIRED_EXAM_SLUG, found: false, applied: false, changed: false });
  assert.equal(missing.updates.length, 0);
  const script = read('scripts/retire-exam-event.mjs');
  assert.doesNotMatch(script, /\.delete|\.create|\.upsert|translations:/);
});

test('a concurrent edit aborts retirement instead of silently overriding it', async () => {
  const race = fixture({ ...exam, id: 'synthetic-exam', published: true, updatedAt: new Date() }, 0);
  await assert.rejects(retireExamEvent(race.client, true), /changed during retirement/);
});

test('deployment tests and reapplies the idempotent retirement after create-only seeds', () => {
  const workflow = read('.github/workflows/deploy.yml');
  assert.match(workflow, /retire-exam-event\.test\.mjs/);
  assert.match(workflow, /cp scripts\/retire-exam-event\.mjs release\/scripts\//);
  assert.equal((workflow.match(/node scripts\/retire-exam-event\.mjs --apply/g) ?? []).length, 3);
  assert.ok(workflow.lastIndexOf('node scripts/seed-current-events.mjs') < workflow.lastIndexOf('node scripts/retire-exam-event.mjs --apply'));
});
