import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CLINIC_SOCIAL_LINKS } from "../lib/clinic-social";
import { clinicConfig } from "../clinic.config";
import { clinic } from "../lib/data";

const read = (file: string) => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("both official destinations match the owner's exact HTTPS channel URLs", () => {
  assert.deepEqual(CLINIC_SOCIAL_LINKS.map(link => link.id), ["youtube", "instagram"]);
  assert.equal(CLINIC_SOCIAL_LINKS[0].href, "https://www.youtube.com/@Dr.BK%EC%9D%98%EC%84%A0%EC%83%A4%EC%9D%B8%ED%81%B4%EB%A6%AC%EB%8B%89");
  assert.equal(CLINIC_SOCIAL_LINKS[1].href, "https://www.instagram.com/sunshine_clinic_official/");
  for (const link of CLINIC_SOCIAL_LINKS) {
    assert.equal(new URL(link.href).protocol, "https:");
    assert.ok(link.label.trim());
    assert.doesNotMatch(link.label, /[가-힣]/, "Platform names are shared proper names across locales");
  }
  assert.equal(clinicConfig.contact.instagramHref, CLINIC_SOCIAL_LINKS[1].href);
  assert.equal(clinic.social.instagram, CLINIC_SOCIAL_LINKS[1].href);
});

test("social links use local SVG icons and safe new tabs without media embeds or requests", () => {
  const source = read("components/ClinicSocialLinks.tsx");
  assert.match(source, /target="_blank" rel="noopener noreferrer"/);
  assert.match(source, /href=\{href\}/);
  assert.match(source, /InstagramIcon, YouTubeIcon/);
  assert.match(source, /data-social-placement=\{placement\}/);
  assert.doesNotMatch(source, /<iframe|<script|<img|fetch\(|setInterval|setTimeout|useEffect|useState/);
});

test("social shortcuts follow the orb state, hide accessibly during chat and stay out of chat action rows", () => {
  const widget = read("components/ChatWidget.tsx");
  const nav = widget.slice(widget.indexOf("<nav\n          data-social-speed-dial"), widget.indexOf("{/* Action chips"));
  assert.match(nav, /aria-hidden=\{!desktopOpen \|\| chatOpen\}/);
  assert.match(nav, /inert=\{!desktopOpen \|\| chatOpen\}/);
  assert.match(nav, /desktopOpen && !chatOpen/);
  assert.match(nav, /<ClinicSocialLinks placement="floating"/);
  assert.match(widget, /bottom-\[calc\(164px\+env\(safe-area-inset-bottom\)\)\]/);
  assert.match(widget, /lg:bottom-7 lg:right-6/);
  const actions = widget.slice(widget.indexOf("const actions = ["), widget.indexOf("function ActionChip"));
  assert.doesNotMatch(actions, /youtube|instagram|ClinicSocialLinks/i);
  const panel = widget.slice(widget.indexOf("{chatOpen && (() =>"));
  assert.doesNotMatch(panel, /ClinicSocialLinks|data-social-speed-dial/);
  assert.equal((widget.match(/<ClinicSocialLinks\b/g) || []).length, 1);
});

test("home and inner-page footers place the official channels beside Naver booking", () => {
  const home = read("app/[locale]/(site)/_components/HomeClosing.tsx");
  const footer = read("app/[locale]/(site)/_components/PreviewFooter.tsx");
  assert.match(home, /href=\{contact\.naverBookingHref\}[^\n]+>Naver<\/a>\s*<ClinicSocialLinks placement="footer"/);
  assert.match(footer, /href=\{s\.naverBookingHref\}/);
  assert.match(footer, /chat\("ctaNaverShort"\)/);
  assert.match(footer, /<ClinicSocialLinks placement="footer"/);
});

test("right-side shortcuts omit booking and show icons only without changing chat or footer labels", () => {
  const widget = read("components/ChatWidget.tsx");
  const social = read("components/ClinicSocialLinks.tsx");
  const dial = widget.slice(widget.indexOf("data-contact-speed-dial"), widget.indexOf("{/* Orb toggle"));
  assert.match(dial, /actions\.filter\(\(a\) => a\.key !== "booking"\)\.map/);
  assert.match(dial, /<ActionChip[\s\S]*?\siconOnly\s/);
  assert.match(dial, /h-11 w-11/);
  assert.match(dial, /aria-hidden=\{!desktopOpen \|\| chatOpen\}/);
  assert.match(dial, /inert=\{!desktopOpen \|\| chatOpen\}/);
  assert.match(widget, /iconOnly = false/);
  assert.match(widget, /iconOnly \? "sr-only" : "leading-none"/);
  assert.match(widget, /aria-label=\{action\.aria\}/);
  assert.match(social, /aria-label=\{label\}/);
  assert.match(social, /placement === "floating" \? "sr-only" : undefined/);
  const panel = widget.slice(widget.indexOf("{chatOpen && (() =>"));
  assert.doesNotMatch(panel, /\biconOnly\b|data-floating-action/);
  assert.match(panel, /\{t\("ctaBookingShort"\)\}/);
});
