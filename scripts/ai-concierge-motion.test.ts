import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { AI_CONCIERGE_IMAGE, AI_CONCIERGE_FONT_STYLESHEET, conciergeLightOffset, conciergeSceneShouldAnimate } from "../lib/ai-concierge-motion";

test("sunlight artwork is locally owned with the reference's Geist typography", () => {
  assert.equal(AI_CONCIERGE_IMAGE, "/clinic/ai-sunlight-cheek-v3.webp");
  assert.ok(existsSync(new URL(`../public${AI_CONCIERGE_IMAGE}`, import.meta.url)));
  assert.match(AI_CONCIERGE_FONT_STYLESHEET, /family=Geist:wght@300;400;500;600;700/);
});

test("ambient sunlight only animates when visible, foregrounded and motion is permitted", () => {
  for (const inView of [true, false]) for (const hidden of [true, false]) for (const reducedMotion of [true, false]) {
    assert.equal(conciergeSceneShouldAnimate({ inView, hidden, reducedMotion }), inView && !hidden && !reducedMotion);
  }
});

test("pointer lighting is bounded, centered and safe for invalid input", () => {
  assert.deepEqual(conciergeLightOffset(.5, .5), { x: 0, y: 0 });
  assert.deepEqual(conciergeLightOffset(0, 0), { x: -24, y: -16 });
  assert.deepEqual(conciergeLightOffset(1, 1), { x: 24, y: 16 });
  assert.deepEqual(conciergeLightOffset(-10, 10), { x: -24, y: 16 });
  assert.deepEqual(conciergeLightOffset(NaN, Infinity), { x: 0, y: 0 });
});

test("observers, events and queued frames are cleaned up without a persistent JS render loop", () => {
  const scene = readFileSync(new URL("../app/[locale]/(site)/_components/AiConciergeScene.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../app/[locale]/(site)/_components/AiConcierge.module.css", import.meta.url), "utf8");
  for (const token of ["IntersectionObserver", "document.hidden", "reducedMotion.matches", "observer.disconnect()", "cancelAnimationFrame(pointerFrame)", "cancelAnimationFrame(fallbackFrame)", "cancelAnimationFrame(fallbackFrameSecond)"]) assert.ok(scene.includes(token), token);
  for (const event of ["visibilitychange", "change", "animationend", "pointermove", "pointerleave"]) assert.ok(scene.includes('removeEventListener("' + event + '"'), event + ": cleanup");
  assert.match(scene, /if \(pointerFrame\) return/);
  assert.match(scene, /if \(!allowed\(\)\) return/);
  assert.match(scene, /pointerType !== "mouse"/);
  assert.match(css, /animation-play-state: paused/);
  assert.match(css, /data-motion="active"[^}]+animation-play-state: running/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.sunbeam \{ animation: none/);
  assert.doesNotMatch(scene, /preventDefault|setInterval|setTimeout|useState|fetch\(|<video|playbackRate/);
});
