import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const source = read("app/[locale]/(site)/_components/AiConcierge.tsx");
const css = read("app/[locale]/(site)/_components/AiConcierge.module.css");

test("the original second-section diagram precedes the third-section AI scene and all existing sections", () => {
  const page = read("app/[locale]/(site)/home/page.tsx");
  const order = ["<HomeHeroVideo", "<SunshineStandardSplit", "<AiConcierge", "<SignatureShowcase", "<PhilosophyLines", "<PatientReviews", "<HomeFaq"];
  for (let i = 1; i < order.length; i++) {
    assert.ok(page.indexOf(order[i - 1]) >= 0 && page.indexOf(order[i - 1]) < page.indexOf(order[i]));
  }
  assert.doesNotMatch(page, /HomeStandard|AiConversationPreview/);
  assert.equal((page.match(/<h1\b/g) ?? []).length, 1);
  assert.equal((page.match(/<SunshineStandardSplit\b/g) ?? []).length, 1);
  assert.equal((page.match(/<AiConcierge\b/g) ?? []).length, 1);
});

test("AI copy stays server rendered while only the decorative particle scene loads in a small client boundary", () => {
  assert.match(source, /getAiConciergeCopy\(locale\)/);
  assert.match(source, /<h2 id="ai-concierge-title"/);
  assert.match(source, /<AiConciergeScene\s*\/>/);
  assert.match(source, /<AiConciergeScene\s*\/>[\s\S]*<h2/);
  assert.match(source, /data-ai-enter/);
  assert.match(source, /data-ai-copy/);
  assert.doesNotMatch(source, /use client|useEffect|useState|<video|<iframe|<canvas|fetch\(|setInterval|setTimeout/);
  const scene = read("app/[locale]/(site)/_components/AiConciergeScene.tsx");
  assert.match(scene, /^['"]use client['"]/);
  assert.match(scene, /data-ai-scene/);
  assert.match(scene, /aria-hidden="true"/);
  assert.doesNotMatch(scene, /<button\b|<a\b|<iframe\b|<canvas\b|fetch\(|setInterval\(/);
  assert.doesNotMatch(source + scene, /data-standard-|HomeStandardScene|AiConversationPreview/);
});

test("the sunlight scene uses an optimized decorative still rather than the reference's fish or old particle clip", () => {
  const scene = read("app/[locale]/(site)/_components/AiConciergeScene.tsx");
  const motion = read("lib/ai-concierge-motion.ts");
  const combined = [source, scene, motion].join("\n");
  assert.match(scene, /<Image src=\{AI_CONCIERGE_IMAGE\} alt="" fill sizes="100vw"/);
  assert.match(scene, /data-ai-sunbeam/);
  assert.match(scene, /data-ai-sunlight/);
  assert.doesNotMatch(combined, /\.mp4|<video|playbackRate/);
  assert.match(combined, /["']\/[^"']+\.(?:webp|jpg|png)["']/);
  assert.doesNotMatch(combined, /<iframe\b|<canvas\b|WebGLRenderer|from ["'](?:three|@react-three\/)/);
});

test("the particle treatment stays scoped, supports reduced motion and never locks the page", () => {
  assert.match(css, /var\(--ai-concierge-surface\)/);
  assert.match(css, /var\(--ai-concierge-foreground\)/);
  assert.doesNotMatch(css, /(?:^|\n)(?:html|body|:root)|:global\((?:html|body)\)/);
  assert.match(css, /animation-play-state: paused/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /max-width: 560px/);
  assert.doesNotMatch(css, /\.content\s*\{[^}]*opacity:\s*0\b/);
});

test("the AI scene has one real-chat action without restoring the removed badges, old CTAs or lower fact lists", () => {
  assert.equal((source.match(/<OpenClinicChatButton\b/g) ?? []).length, 1);
  assert.match(source, /copy\.action/);
  assert.match(source, /copy\.disclaimer/);
  assert.doesNotMatch(source, /<(?:a|button|ol|ul|li)\b|<Link\b/);
  assert.doesNotMatch(source, /styles\.(?:badge|facts|steps)\b|data-standard-link|copy\.steps|copy\.preview/);
  assert.doesNotMatch(source, /한 사람의 피부에서 시작하는 진료|CONSULTATION|PRIVATE CARE|RECOVERY/);
  assert.doesNotMatch(source, /THE SUNSHINE STANDARD|homeStandard|t\("topNote"\)/);
  assert.match(css, /object-position: 70% center/);
  assert.doesNotMatch(source, /copy\.languageLabel|styles\.eyebrow/);
});

test("obsolete standalone introduction and sample-conversation renderers are not retained beside the AI scene", () => {
  for (const file of [
    "app/[locale]/(site)/_components/HomeStandard.tsx",
    "app/[locale]/(site)/_components/HomeStandardScene.tsx",
    "app/[locale]/(site)/_components/AiConversationPreview.tsx",
    "lib/home-standard-motion.ts",
  ]) {
    assert.equal(existsSync(new URL(`../${file}`, import.meta.url)), false, file);
  }
});

test("the refined scene uses bounded ambient interaction and cleans up listeners", () => {
  const scene = read("app/[locale]/(site)/_components/AiConciergeScene.tsx");
  assert.match(scene, /conciergeLightOffset\(pointer.x, pointer.y\)/);
  assert.match(scene, /event.pointerType !== "mouse"/);
  assert.match(scene, /conciergeSceneShouldAnimate/);
  assert.match(scene, /removeEventListener\("pointermove", pointerMove\)/);
  assert.match(scene, /cancelAnimationFrame\(pointerFrame\)/);
  assert.match(css, /backdrop-filter: blur\(14px\)/);
  assert.match(css, /\.action\s*\{[^}]*background: transparent/);
  assert.match(css, /\.actions\s*\{[^}]*justify-content: center; width: 100%/);
  assert.match(css, /0 0 36px rgb\(255 240 220 \/ 16%\)/);
  assert.match(css, /\.sunlight, \.action \{ transform: none; transition: none; \}/);
});
