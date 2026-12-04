import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../components/HomeHeroVideo.tsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/[locale]/(site)/home/page.tsx", import.meta.url), "utf8");

test("hero retains approved framing, mute, loop and inline playback", () => {
  assert.match(source, /pointer-events-none absolute inset-0 h-full w-full object-cover object-center/);
  assert.match(source, /\bmuted\b/);
  assert.match(source, /\bloop\b/);
  assert.match(source, /\bplaysInline\b/);
  assert.match(source, /preload="metadata"/);
  assert.doesNotMatch(source, /src="\/clinic\/hero\.mp4"/);
  assert.match(source, /media="\(max-width: 767px\)" src="\/clinic\/hero-1920-v1\.mp4"/);
  assert.match(source, /src="\/clinic\/hero-2400-v1\.mp4"/);
  assert.match(page, /relative h-screen w-full overflow-hidden bg-ink text-cream/);
  assert.match(page, /<HomeHeroVideo \/>/);
});

test("offscreen, hidden and reduced-motion states pause decoding with proper cleanup", () => {
  assert.match(source, /new IntersectionObserver/);
  assert.match(source, /entry\.isIntersecting/);
  assert.match(source, /!disposed && inView && !document\.hidden && !motion\.matches/);
  assert.match(source, /video\.pause\(\)/);
  assert.match(source, /observer\.disconnect\(\)/);
  assert.match(source, /removeEventListener\("visibilitychange", sync\)/);
  assert.match(source, /removeEventListener\("change", sync\)/);
  assert.match(source, /removeEventListener\("pagehide", pause\)/);
  assert.match(source, /removeEventListener\("pageshow", sync\)/);
  assert.match(source, /video\.play\(\)\.then/);
  assert.match(source, /if \(!shouldPlay\(\)\) video\.pause\(\)/);
  assert.doesNotMatch(source, /setInterval|requestAnimationFrame/);
});

test("original poster remains the same full frame and is preloaded as a compressed derivative", () => {
  assert.match(source, /poster="\/clinic\/hero-poster-v1\.webp"/);
  assert.match(page, /rel="preload" as="image" href="\/clinic\/hero-poster-v1\.webp" fetchPriority="high"/);
});
