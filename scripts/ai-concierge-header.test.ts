import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { conciergeIntersectsHeader, resolveHomeHeaderSurface } from "../lib/ai-concierge-header";

test("the concierge owns the header exactly while crossing its real lower edge", () => {
  const active = (sectionTop: number, sectionBottom: number, headerBottom = 112) =>
    conciergeIntersectsHeader({ sectionTop, sectionBottom, headerBottom });
  assert.equal(active(113, 1000), false);
  assert.equal(active(112, 1000), true);
  assert.equal(active(-300, 113), true);
  assert.equal(active(-300, 112), false);
  assert.equal(active(-300, -10), false);
  assert.equal(active(80, 700, 80), true);
  assert.equal(active(81, 700, 80), false);
  assert.equal(active(112.2, 1000), true);
  assert.equal(active(-300, 112.2), false);
  assert.equal(active(112.6, 1000), false);
});

test("invalid or zero-height measurements never activate the header", () => {
  for (const input of [
    { sectionTop: 0, sectionBottom: 0, headerBottom: 112 },
    { sectionTop: 10, sectionBottom: 5, headerBottom: 112 },
    { sectionTop: 0, sectionBottom: 500, headerBottom: 0 },
    { sectionTop: Number.NaN, sectionBottom: 500, headerBottom: 112 },
    { sectionTop: 0, sectionBottom: Infinity, headerBottom: 112 },
  ]) assert.equal(conciergeIntersectsHeader(input), false);
});

test("direct anchor entry and reverse scrolling do not depend on previous state", () => {
  assert.deepEqual([
    [700, 1500], [80, 880], [-300, 500], [-800, 0], [-300, 500], [700, 1500],
  ].map(([sectionTop, sectionBottom]) => conciergeIntersectsHeader({ sectionTop, sectionBottom, headerBottom: 80 })),
  [false, true, true, false, true, false]);
});

test("the concierge overrides existing closing scenes on all localized home routes", () => {
  for (const pathname of ["/home", "/home/", "/ko/home", "/en/home", "/ja/home", "/zh/home/"]) {
    for (const closingPhase of ["paper", "care", "contact"] as const) {
      assert.equal(resolveHomeHeaderSurface({ pathname, menuOpen: false, conciergeAtHeader: true, closingPhase }), "concierge");
    }
  }
});

test("leaving the section restores closing tones and open mobile menus stay on cream", () => {
  for (const closingPhase of ["paper", "care", "contact"] as const) {
    assert.equal(resolveHomeHeaderSurface({ pathname: "/zh/home", menuOpen: false, conciergeAtHeader: false, closingPhase }),
      closingPhase === "paper" ? "default" : closingPhase);
    assert.equal(resolveHomeHeaderSurface({ pathname: "/zh/home", menuOpen: true, conciergeAtHeader: true, closingPhase }), "default");
  }
});

test("route changes cannot retain a stale concierge or closing color", () => {
  for (const pathname of ["/", "/zh", "/en/journal", "/ja/about", "/journal", "/other/home", "/zh/treatments/home"]) {
    assert.equal(resolveHomeHeaderSurface({ pathname, menuOpen: false, conciergeAtHeader: true, closingPhase: "contact" }), "default");
  }
});

test("media uses its own surface across home locales and restores menu and route defaults", () => {
  for (const pathname of ["/home", "/ko/home", "/en/home", "/ja/home", "/zh/home/"]) {
    for (const closingPhase of ["paper", "care", "contact"] as const) {
      const state = { pathname, menuOpen: false, conciergeAtHeader: false, mediaAtHeader: true, closingPhase };
      assert.equal(resolveHomeHeaderSurface(state), "media");
      assert.equal(resolveHomeHeaderSurface({ ...state, menuOpen: true }), "default");
      assert.equal(resolveHomeHeaderSurface({ ...state, pathname: "/about" }), "default");
      assert.equal(resolveHomeHeaderSurface({ ...state, mediaAtHeader: false }), closingPhase === "paper" ? "default" : closingPhase);
    }
  }
});

test("equipment uses its light beige surface on home routes without leaking into menus or other pages", () => {
  for (const pathname of ["/home", "/ko/home", "/en/home", "/ja/home", "/zh/home/"]) {
    for (const closingPhase of ["paper", "care", "contact"] as const) {
      const state = { pathname, menuOpen: false, conciergeAtHeader: false, equipmentAtHeader: true, closingPhase };
      assert.equal(resolveHomeHeaderSurface(state), "equipment");
      assert.equal(resolveHomeHeaderSurface({ ...state, menuOpen: true }), "default");
      assert.equal(resolveHomeHeaderSurface({ ...state, pathname: "/en/about" }), "default");
      assert.equal(resolveHomeHeaderSurface({ ...state, conciergeAtHeader: true }), "concierge");
      assert.equal(resolveHomeHeaderSurface({ ...state, equipmentAtHeader: false }), closingPhase === "paper" ? "default" : closingPhase);
    }
  }
});

test("equipment background and header use the same beige token without changing the panel opacity", () => {
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const header = read("app/[locale]/(site)/_components/PreviewHeader.tsx");
  const css = read("app/globals.css");
  assert.match(read("app/[locale]/(site)/home/page.tsx"), /<GlassRise id="signature-selection"/);
  assert.match(css, /--home-equipment-surface: #e9e0d5;/);
  assert.match(css, /#signature-selection\s*\{[^}]*color-mix\(in srgb, var\(--home-equipment-surface\) 80%, transparent\)/);
  assert.match(header, /document\.getElementById\("signature-selection"\)/);
  assert.match(header, /observer\.observe\(equipmentSection\)/);
  assert.match(header, /data-equipment-tone=\{equipment \? "signature" : undefined\}/);
  assert.match(header, /equipment \? \{ backgroundColor: "var\(--home-equipment-surface\)" \}/);
});

test("the dark AI header keeps light navigation, cream dropdown tokens and cleans up its observers and listeners", () => {
  const source = readFileSync(new URL("../app/[locale]/(site)/_components/PreviewHeader.tsx", import.meta.url), "utf8");
  assert.match(source, /data-concierge-tone=\{concierge \? locale : undefined\}/);
  assert.match(source, /backgroundColor: media \? "var\(--home-media-surface\)" : "var\(--ai-concierge-surface\)"/);
  assert.match(source, /"--color-cream": "var\(--sunshine-cream\)"/);
  assert.match(source, /"--color-ink": "var\(--sunshine-ink\)"/);
  assert.match(source, /const darkSurface = closing \|\| concierge \|\| media;/);
  assert.match(source, /const lightText = darkSurface \|\| !solid;/);
  assert.match(source, /header\?\.getBoundingClientRect\(\)\.bottom/);
  assert.match(source, /observer\.disconnect\(\)/);
  assert.match(source, /cancelAnimationFrame\(frame\)/);
  for (const event of ["scroll", "resize", "pageshow", "hashchange"]) {
    assert.match(source, new RegExp(`removeEventListener\\("${event}", schedule\\)`));
  }
});
