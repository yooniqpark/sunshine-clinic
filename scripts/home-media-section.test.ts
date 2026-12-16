import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HOME_MEDIA_COPY, HOME_MEDIA_VIDEO_IDS } from "../lib/home-media";
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
test("official media follows AI and precedes reviews", () => {
  const page = read("app/[locale]/(site)/home/page.tsx");
  assert.ok(page.indexOf("<AiConcierge") < page.indexOf("<HomeMedia"));
  assert.ok(page.indexOf("<HomeMedia") < page.indexOf("<PatientReviews"));
});
test("two publisher players preserve thumbnails without copied stills or autoplay", () => {
  const source = read("app/[locale]/(site)/_components/HomeMedia.tsx");
  assert.deepEqual(HOME_MEDIA_VIDEO_IDS, ["3RQWpJn_xzA", "-VWnHz6Vw2E"]);
  assert.match(source, /youtube-nocookie\.com\/embed/);
  assert.match(source, /loading="lazy"/);
  assert.match(source, /strict-origin-when-cross-origin/);
  assert.doesNotMatch(source, /<a\b|t\.watch/);
  assert.doesNotMatch(source, /<img|<Image|autoplay=1|Stories beyond|진료실 안팎의 이야기를/);
});
test("each language has matching personal and external-activity stories without medical endorsement", () => {
  assert.deepEqual(HOME_MEDIA_COPY.ko.stories.map(story => story.heading), ["진료실 밖의 이야기", "방송과 대외활동"]);
  for (const [locale, t] of Object.entries(HOME_MEDIA_COPY)) {
    assert.equal(t.stories.length, 2);
    for (const story of t.stories) {
      assert.ok(story.heading && story.description && story.source);
      assert.doesNotMatch(story.description, /보증|인증|추천|guarantee|endors/i);
    }
    if (locale !== "ko") assert.doesNotMatch(JSON.stringify(t), /[가-힣]/);
  }
});
test("separately ruled rows alternate video/text and stack heading first on mobile", () => {
  const source = read("app/[locale]/(site)/_components/HomeMedia.tsx");
  const css = read("app/[locale]/(site)/_components/HomeMedia.module.css");
  assert.match(source, /data-media-row data-layout=\{index === 0 \? "video-first" : "text-first"\}/);
  assert.match(source, /data-media-copy/);
  assert.match(source, /data-media-player/);
  assert.match(css, /grid-template-areas: "player copy"/);
  assert.match(css, /\[data-layout="text-first"\][^}]*grid-template-areas: "copy player"/);
  assert.match(css, /\.row\s*\{[^}]*border-bottom: 1px solid/);
  assert.match(css, /max-width: 767px/);
  assert.match(css, /grid-template-areas: "copy" "player"/);
});

test("the media section and its scroll-aware header share one brown surface token", () => {
  const header = read("app/[locale]/(site)/_components/PreviewHeader.tsx");
  const css = read("app/[locale]/(site)/_components/HomeMedia.module.css");
  assert.match(read("app/globals.css"), /--home-media-surface: #241e19;/);
  assert.match(css, /background: var\(--home-media-surface\)/);
  assert.match(header, /document\.getElementById\("sunshine-on-air"\)/);
  assert.match(header, /observer\.observe\(mediaSection\)/);
  assert.match(header, /data-media-tone=\{media \? "on-air" : undefined\}/);
  assert.match(header, /backgroundColor: media \? "var\(--home-media-surface\)"/);
  assert.match(css, /scroll-margin-top: 78px/);
  assert.match(css, /min-width: 1280px[^}]*\.section \{ scroll-margin-top: 110px/);
});
