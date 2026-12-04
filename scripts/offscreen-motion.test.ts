import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createVisibleAnimationLoop } from "../lib/visible-animation-loop";

function fixture() {
  let id = 0;
  const queue = new Map<number, (timestamp: number) => void>();
  const elapsed: number[] = [];
  const loop = createVisibleAnimationLoop(dt => elapsed.push(dt), {
    request(callback) { queue.set(++id, callback); return id; },
    cancel(frame) { queue.delete(frame); },
  });
  const step = (now: number) => {
    const current = [...queue.values()];
    queue.clear();
    current.forEach(callback => callback(now));
  };
  return { loop, queue, elapsed, step };
}

test("an offscreen/stopped loop retains no scheduled frame", () => {
  const f = fixture();
  assert.equal(f.queue.size, 0);
  f.loop.start();
  f.loop.start();
  assert.equal(f.queue.size, 1);
  f.step(100);
  f.step(116);
  assert.deepEqual(f.elapsed, [0, 16]);
  f.loop.stop();
  assert.equal(f.queue.size, 0);
  f.step(5000);
  assert.deepEqual(f.elapsed, [0, 16]);
});

test("resuming after hidden/offscreen never catches up or duplicates frames", () => {
  const f = fixture();
  f.loop.start();
  f.step(100);
  const stale = [...f.queue.values()][0];
  f.loop.stop();
  f.loop.start();
  stale(9900);
  assert.equal(f.queue.size, 1);
  assert.deepEqual(f.elapsed, [0]);
  f.step(10000);
  f.step(10016);
  assert.deepEqual(f.elapsed, [0, 0, 16]);
  f.step(12000);
  assert.equal(f.elapsed.at(-1), 64);
  f.loop.stop();
  assert.equal(f.queue.size, 0);
});

const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const signature = read("app/[locale]/(site)/_components/SignatureShowcase.tsx");
const glass = read("components/GlassRise.tsx");
const philosophy = read("app/[locale]/(site)/_components/PhilosophyLines.tsx");
const css = read("app/globals.css");

test("signature animation requires viewport, visible document and no reduced motion", () => {
  assert.match(signature, /ready && inView && !document\.hidden && !motion\.matches/);
  assert.match(signature, /new IntersectionObserver/);
  assert.match(signature, /observer\.disconnect\(\)/);
  assert.match(signature, /document\.removeEventListener\("visibilitychange", sync\)/);
  assert.match(signature, /motion\.removeEventListener\("change", sync\)/);
  assert.match(signature, /loop\.stop\(\)/);
  assert.doesNotMatch(signature, /applyCoverflow|scheduleApply|cardMetaRef|priority=/);
});

test("signature keeps identical image framing, cards, motion speed and controls", () => {
  assert.match(signature, /const SPEED = 55;/);
  assert.match(signature, /pausedUntilRef\.current = performance\.now\(\) \+ 2500/);
  assert.match(signature, /pausedUntilRef\.current = performance\.now\(\) \+ 900/);
  assert.match(signature, /h-\[380px\] w-\[285px\]/);
  assert.match(signature, /lg:h-\[480px\] lg:w-\[360px\]/);
  assert.match(signature, /sizes="\(max-width: 1024px\) 285px, 360px"/);
  assert.match(signature, /className="object-cover object-center"/);
  assert.match(signature, /loading="lazy"/);
  assert.match(signature, /aria-label=\{previousLabel\}/);
  assert.match(signature, /aria-label=\{nextLabel\}/);
});

test("glass reveal retains its timing and only suspends blur outside warm viewport", () => {
  assert.match(glass, /threshold: 0\.08/);
  assert.match(glass, /rootMargin: "200px"/);
  assert.match(glass, /String\(!nearViewport \|\| document\.hidden\)/);
  assert.match(glass, /setTimeout\(release, 1100\)/);
  assert.match(glass, /delete el\.dataset\.rising/);
  assert.match(glass, /removeEventListener\("transitionend", transitionEnd\)/);
  const base = css.match(/\.glass-rise \{([^}]+)\}/)?.[1] ?? "";
  assert.match(base, /translateY\(72px\)/);
  assert.match(base, /opacity 1s/);
  assert.doesNotMatch(base, /will-change/);
  assert.match(css, /\.glass-rise\[data-rising="true"\] \{\s*will-change: transform, opacity;/);
  assert.match(css, /\.glass-rise\[data-glass-offscreen="true"\] \{[^}]*backdrop-filter: none;/);
});

test("philosophy stops scroll work offscreen and keeps original word interpolation", () => {
  assert.match(philosophy, /inView && !document\.hidden && !motion\.matches && !raf/);
  assert.match(philosophy, /rootMargin: "200px"/);
  assert.match(philosophy, /observer\.disconnect\(\)/);
  assert.match(philosophy, /vh \* 0\.9 - rect\.top/);
  assert.match(philosophy, /p \* \(n \+ 2\) - i/);
  const base = css.match(/\.philo-word \{([^}]+)\}/)?.[1] ?? "";
  assert.match(base, /filter: blur/);
  assert.match(base, /opacity: calc\(0\.16 \+ 0\.84/);
  assert.doesNotMatch(base, /will-change/);
});
