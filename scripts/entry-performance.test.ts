import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bindSplashPlayback } from "../lib/splash-video";
import { siteFontStylesheets } from "../lib/site-fonts";

class Query extends EventTarget {
  constructor(public matches = false) { super(); }
  set(matches: boolean) { this.matches = matches; this.dispatchEvent(new Event("change")); }
}
class Page extends EventTarget {
  hidden = false;
  visibility(hidden: boolean) { this.hidden = hidden; this.dispatchEvent(new Event("visibilitychange")); }
}
function playback({ reduced = false, hidden = false, pending = false } = {}) {
  const motion = new Query(reduced), viewport = new Query(), page = new Page(), lifecycle = new EventTarget();
  page.hidden = hidden;
  let plays = 0, pauses = 0, loads = 0, resolvePlay = () => {};
  const video = {
    play() { plays++; return pending ? new Promise<void>(resolve => { resolvePlay = resolve; }) : Promise.resolve(); },
    pause() { pauses++; }, load() { loads++; },
  };
  const cleanup = bindSplashPlayback(
    video as unknown as HTMLVideoElement,
    motion as unknown as MediaQueryList,
    viewport as unknown as MediaQueryList,
    page,
    lifecycle as unknown as Window,
  );
  return { motion, viewport, page, lifecycle, cleanup, counts: () => ({ plays, pauses, loads }), resolve: () => resolvePlay() };
}

test("entry markup provides one video with desktop-first selection, a mobile fallback and a no-JS poster", () => {
  const source = readFileSync(new URL("../components/ResponsiveSplashVideo.tsx", import.meta.url), "utf8");
  const entry = readFileSync(new URL("../app/[locale]/(site)/_components/EntrySplash.tsx", import.meta.url), "utf8");
  assert.equal((source.match(/<video\b/g) || []).length, 1);
  assert.doesNotMatch(entry, /<video\b/);
  assert.match(source, /media="\(min-width: 640px\)" src="\/splash\.webm\?v=2"/);
  assert.match(source, /<source src="\/splash-mobile\.webm\?v=2"/);
  assert.ok(source.indexOf('src="/splash.webm') < source.indexOf('src="/splash-mobile.webm'));
  assert.match(source, /preload="none"/); assert.doesNotMatch(source, /autoPlay/);
  assert.match(source, /poster="\/splash-poster-v1\.webp"/);
  assert.match(source, /aria-hidden="true"/); assert.match(source, /tabIndex=\{-1\}/);
  assert.match(entry, /href="\/home"/); assert.match(entry, /prefetch=\{false\}/);
  assert.match(entry, /prefers-reduced-motion: reduce/);
});

test("reduced-motion and hidden entry pages do not start video loading", () => {
  for (const options of [{ reduced: true }, { hidden: true }]) {
    const f = playback(options);
    assert.equal(f.counts().plays, 0); assert.equal(f.counts().loads, 0);
    f.viewport.set(true);
    assert.equal(f.counts().plays, 0); assert.equal(f.counts().loads, 0);
    f.cleanup();
  }
});

test("a viewport change reloads only the selected source, deferring work while hidden", async () => {
  const f = playback();
  assert.equal(f.counts().plays, 1); assert.equal(f.counts().loads, 0);
  f.viewport.set(true);
  assert.equal(f.counts().plays, 2); assert.equal(f.counts().loads, 1);
  f.page.visibility(true); f.viewport.set(false);
  assert.equal(f.counts().plays, 2); assert.equal(f.counts().loads, 1);
  f.page.visibility(false);
  assert.equal(f.counts().plays, 3); assert.equal(f.counts().loads, 2);
  f.motion.set(true); assert.equal(f.counts().plays, 3);
  f.motion.set(false); assert.equal(f.counts().plays, 4); assert.equal(f.counts().loads, 2);
  await Promise.resolve(); f.cleanup();
});

test("pagehide and cleanup prevent late autoplay completion or lifecycle events from resuming work", async () => {
  const f = playback({ pending: true });
  f.lifecycle.dispatchEvent(new Event("pagehide"));
  const paused = f.counts().pauses; f.resolve(); await Promise.resolve();
  assert.ok(f.counts().pauses > paused);
  f.lifecycle.dispatchEvent(new Event("pageshow")); assert.equal(f.counts().plays, 2);
  f.cleanup(); const counts = f.counts();
  f.viewport.set(true); f.motion.set(false); f.page.visibility(false); f.lifecycle.dispatchEvent(new Event("pageshow"));
  assert.deepEqual(f.counts(), counts);
  f.resolve(); await Promise.resolve();
  assert.equal(f.counts().plays, counts.plays);
});

test("each locale requests its existing body face without other locale font families or broken fallbacks", () => {
  const expected = { ko: "SUIT", en: "family=Inter", ja: "family=Noto+Sans+JP", zh: "family=Noto+Sans+SC" };
  for (const [locale, family] of Object.entries(expected)) {
    const hrefs = siteFontStylesheets(locale).join("\n");
    assert.ok(hrefs.includes(family));
    for (const [other, otherFamily] of Object.entries(expected)) if (other !== locale) assert.ok(!hrefs.includes(otherFamily), `${locale}: ${otherFamily}`);
    assert.doesNotMatch(hrefs, /fonts\/variable\/|pretendard|Noto\+Serif\+KR|Gowun\+Batang/i);
    for (const retained of ["Cormorant+Garamond", "Diphylleia", "Allura", "maru-buri.css"]) assert.ok(hrefs.includes(retained));
  }
  assert.deepEqual(siteFontStylesheets("unknown"), siteFontStylesheets("ko"));
  const layout = readFileSync(new URL("../app/[locale]/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /<SiteFontStyles locale=\{locale\} \/>/);
});

test("both headers keep locale-aware links while disabling automatic prefetch for every menu destination", () => {
  for (const path of ["../app/[locale]/(site)/_components/PreviewHeader.tsx", "../components/Header.tsx"]) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(source, /import \{ Link \} from "@\/i18n\/navigation"/);
    const links = [...source.matchAll(/<Link\b([\s\S]*?)>/g)];
    assert.ok(links.length >= 6);
    for (const link of links) assert.match(link[1], /prefetch=\{false\}/, path);
    assert.match(source, /href=\{c\.href\}/); assert.match(source, /onClick=/);
  }
});
