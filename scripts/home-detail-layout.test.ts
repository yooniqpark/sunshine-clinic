import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const closing = readFileSync(new URL("../app/[locale]/(site)/_components/HomeClosing.module.css", import.meta.url), "utf8");
const standard = readFileSync(new URL("../app/[locale]/(site)/_components/SunshineStandardSplit.tsx", import.meta.url), "utf8");

test("the closing surface clips its translated rail without making a new scrolling container", () => {
  const scene = closing.match(/\.scene\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.match(scene, /overflow:\s*clip/);
  assert.doesNotMatch(scene, /overflow:\s*(?:auto|scroll|hidden)/);
  assert.match(closing, /translateY\(var\(--closing-rail-shift/);
});

test("the skin chapter cue clears the existing overlapping panel on desktop and mobile", () => {
  assert.match(standard, /data-standard-cue[^\n]+bottom-14/);
  assert.match(standard, /TAP TO CONTINUE/);
  assert.match(standard, /String\(active \+ 1\)\.padStart\(2, "0"\)\} \/ 04/);
});

test("diagram annotations have a readable secondary tier without flattening the active chapter", () => {
  assert.match(standard, /data-layer-label=\{l\.label\}[^\n]+text-\[10px\][^\n]+tracking-\[0\.16em\]/);
  assert.match(standard, /data-chapter-label=\{ch\.key\}/);
  assert.match(standard, /isActive \? "text-cream" : "text-cream\/50"/);
  assert.match(standard, /color: isActive \? ch\.color : undefined/);
});
