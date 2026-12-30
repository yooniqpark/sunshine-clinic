import assert from "node:assert/strict";
import test from "node:test";
import { getJanuaryEventSeed } from "../lib/january-event";
import { buildJanuaryPosterPatch } from "./release-january-poster.mjs";

test("the January artwork update preserves customized offers, dates, visibility and author", () => {
  const source = getJanuaryEventSeed();
  const document = JSON.parse(source.templateData);
  document.sections[0].rows[0].eventPrice = "105만원";
  document.theme.accent = "#123456";
  document.posterFit = "cover";
  document.theme.background = "#f5e5bc";
  const current = {
    ...source, id: "local-fixture", authorId: "original-owner", published: false,
    startsAt: "2027-01-02", endsAt: "2027-01-30", sortIndex: 9,
    photoUrl: "/events/new-year-sunrise-2027-v2.webp", templateData: JSON.stringify(document),
  };
  const patch = buildJanuaryPosterPatch(current, source);
  assert.deepEqual(Object.keys(patch).sort(), ["bgColor", "photoUrl", "templateData"]);
  const updated = { ...current, ...patch };
  assert.equal(updated.published, false);
  assert.equal(updated.authorId, current.authorId);
  assert.equal(updated.startsAt, current.startsAt);
  assert.equal(updated.endsAt, current.endsAt);
  assert.equal(updated.sortIndex, current.sortIndex);
  const actual = JSON.parse(updated.templateData);
  assert.deepEqual(actual.sections, document.sections);
  assert.equal(actual.theme.accent, "#123456");
  assert.equal(actual.posterFit, "contain");
  assert.equal(actual.theme.background, source.bgColor);
  assert.deepEqual(buildJanuaryPosterPatch(updated, source), patch);
});

test("unknown administrator photos, wrong slugs and malformed templates fail without changes", () => {
  const source = getJanuaryEventSeed();
  for (const current of [
    { ...source, photoUrl: "/uploads/admin-custom.webp" },
    { ...source, slug: "another-event" },
    { ...source, templateData: "{}" },
  ]) {
    const before = structuredClone(current);
    assert.throws(() => buildJanuaryPosterPatch(current, source));
    assert.deepEqual(current, before);
  }
});

test("the previous blue artwork upgrades to the new poster without changing its stored offers", () => {
  const source = getJanuaryEventSeed();
  const current = { ...source, photoUrl: "/events/january-new-year-2027-blue-v1.webp" };
  const before = structuredClone(current);
  const patch = buildJanuaryPosterPatch(current, source);
  assert.equal(patch.photoUrl, "/events/january-new-year-2027-blue-v2.webp");
  assert.deepEqual(JSON.parse(patch.templateData).sections, JSON.parse(current.templateData).sections);
  assert.deepEqual(current, before);
  assert.deepEqual(buildJanuaryPosterPatch({ ...current, ...patch }, source), patch);
});
