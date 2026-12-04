import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getPatientReviews, PATIENT_REVIEW_COPY, REVIEW_LOCALES, selectPatientReviews, type PatientReviewRecord } from "../lib/patient-reviews";
import { reviewFrameDistance, wrapReviewOffset } from "../lib/review-carousel";

// Synthetic unit-test input only; never imported by the website.
const fixture: PatientReviewRecord = {
  id: "unit-test-only", clinic: "sunshine", platform: "naver", author: "테스트작성자", date: "2026-12-01", dateKind: "visit",
  text: { ko: "단위 테스트 전용 합성 텍스트입니다. 실제 후기가 아닙니다." },
  sourceReference: "unit-test-only", sourceVerified: true, consentConfirmed: true, publicationApproved: true,
};

test("The owner-confirmed excerpts are public in each language with only masked display fields", () => {
  for (const locale of REVIEW_LOCALES) {
    const published = getPatientReviews(locale);
    const preview = getPatientReviews(locale, true);
    assert.equal(published.length, 6);
    assert.deepEqual(published, preview);
    assert.equal(preview.length, 6);
    assert.equal(preview.filter(review => review.platform === "naver").length, 3);
    assert.equal(preview.filter(review => review.platform === "kakao").length, 3);
    assert.ok(preview.every(review => review.excerpt && /^[^*]\*\*\*$/.test(review.authorLabel)));
    assert.ok(preview.every(review => /^2026-\d{2}-\d{2}$/.test(review.date)));
  }
});

test("Only attributed, consented and approved Sunshine records may be displayed", () => {
  assert.equal(selectPatientReviews([fixture], "ko").length, 1);
  for (const patch of [
    { consentConfirmed: false }, { publicationApproved: false }, { sourceVerified: false }, { sourceReference: "" },
    { author: "" }, { id: "" }, { date: "2026-02-31" }, { date: "not-a-date" },
    { clinic: "another-clinic" }, { platform: "unverified" }, { dateKind: "unknown" },
  ]) assert.equal(selectPatientReviews([{ ...fixture, ...patch } as PatientReviewRecord], "ko").length, 0);
});

test("Public fields mask the author and never serialize private source references", () => {
  const [review] = selectPatientReviews([fixture], "ko");
  assert.equal(review.authorLabel, "테***");
  assert.equal(review.text, fixture.text.ko);
  assert.equal("sourceReference" in review, false);
  assert.equal("author" in review, false);
  assert.equal("rating" in review, false);
  assert.equal("url" in review, false);
});

test("Missing translations cannot silently leak Korean testimonials into other languages", () => {
  for (const locale of ["en", "ja", "zh"]) assert.deepEqual(selectPatientReviews([fixture], locale), []);
  assert.deepEqual(selectPatientReviews([{ ...fixture, text: { en: fixture.text.ko } }], "en"), []);
  assert.equal(selectPatientReviews([{ ...fixture, text: { en: "Synthetic test text, not an actual review." } }], "en").length, 1);
});

test("Duplicate, blank and oversized text entries fail closed", () => {
  assert.equal(selectPatientReviews([fixture, fixture], "ko").length, 1);
  for (const text of [" ", "x".repeat(3001)]) assert.deepEqual(selectPatientReviews([{ ...fixture, text: { ko: text } }], "ko"), []);
});

test("Each language has matching controls and explicitly labeled non-testimonial preview cards", () => {
  const fields = Object.keys(PATIENT_REVIEW_COPY.ko).sort();
  for (const locale of REVIEW_LOCALES) {
    const copy = PATIENT_REVIEW_COPY[locale];
    assert.deepEqual(Object.keys(copy).sort(), fields);
    assert.ok(Object.values(copy.controls).every(value => value.trim()));
    assert.ok(copy.previewLabel);
    if (locale !== "ko") assert.doesNotMatch(JSON.stringify(copy), /[가-힣]/);
  }
});

test("The homepage renders text cards without platform links, invented ratings or raw HTML", () => {
  const component = readFileSync(new URL("../app/[locale]/(site)/_components/PatientReviews.tsx", import.meta.url), "utf8");
  assert.ok(component.includes("if (!reviews.length && !preview) return null"));
  assert.ok(component.includes("data-nosnippet"));
  assert.ok(component.includes("data-review-placeholder"));
  assert.ok(component.includes('data-review-design="clean-editorial"'));
  assert.doesNotMatch(component, /<a\b|href=|dangerouslySetInnerHTML|aggregateRating|★★★★★/);
  const home = readFileSync(new URL("../app/[locale]/(site)/home/page.tsx", import.meta.url), "utf8");
  assert.equal((home.match(/<PatientReviews /g) ?? []).length, 1);
  assert.ok(home.includes('process.env.NODE_ENV === "development" && process.env.CLINIC_FACTORY_PREVIEW === "true"'));
});

test("The selected clean editorial cards stay white with a subtle avatar and ruled date footer", () => {
  const css = readFileSync(new URL("../app/[locale]/(site)/_components/PatientReviews.module.css", import.meta.url), "utf8");
  assert.match(css, /\.card \{[^}]*border-radius: 14px;[^}]*background: #ffffff;/);
  assert.match(css, /\.avatar \{[^}]*background: #ede6dc;[^}]*color: #967759;/);
  assert.match(css, /\.cardFooter \{[^}]*border-top: 1px solid #e6ded4;/);
  assert.match(css, /\.previous \{ left: -22px;/);
  assert.match(css, /\.next \{ right: -22px;/);
});

test("The review section keeps only the small accessible heading, without the removed large title", () => {
  const component = readFileSync(new URL("../app/[locale]/(site)/_components/PatientReviews.tsx", import.meta.url), "utf8");
  assert.match(component, /<h2 id="patient-reviews-title" className=\{styles\.eyebrow\}>PATIENT REVIEWS<\/h2>/);
  assert.doesNotMatch(component, /copy\.title|styles\.title/);
  for (const locale of REVIEW_LOCALES) assert.equal("title" in PATIENT_REVIEW_COPY[locale], false);
});

test("Carousel keeps native swiping, keyboard navigation, pause and reduced-motion support", () => {
  const component = readFileSync(new URL("../app/[locale]/(site)/_components/PatientReviewCarousel.tsx", import.meta.url), "utf8");
  assert.match(component, /prefers-reduced-motion: reduce/);
  assert.match(component, /cancelAnimationFrame/);
  assert.doesNotMatch(component, /setInterval/);
  assert.match(component, /document\.hidden/);
  assert.match(component, /ArrowLeft/);
  assert.match(component, /ArrowRight/);
  assert.match(component, /aria-pressed/);
  assert.match(component, /IntersectionObserver/);
  assert.match(component, /aria-hidden="true" inert data-review-clone/);
  assert.match(component, /data-review-direction="previous"/);
  assert.match(component, /data-review-direction="next"/);
});

test("Infinite offsets wrap without a visible end and preserve fractional motion", () => {
  assert.equal(wrapReviewOffset(1700, 1000, 600), 1100);
  assert.equal(wrapReviewOffset(950, 1000, 600), 1550);
  assert.equal(wrapReviewOffset(1600, 1000, 600), 1000);
  assert.equal(wrapReviewOffset(1000.25, 1000, 600), 1000.25);
  assert.equal(wrapReviewOffset(1400, 1000, 0), 1000);
  assert.ok(Math.abs(reviewFrameDistance(1000 / 60) * 60 - 24) < 0.00001);
  assert.equal(reviewFrameDistance(10000), reviewFrameDistance(64));
  assert.equal(reviewFrameDistance(-1), 0);
});

test("Reviewed snapshots use short excerpts, masked names and no unsupported rating data", () => {
  const data = JSON.parse(readFileSync(new URL("../content/patient-reviews.json", import.meta.url), "utf8"));
  assert.equal(data.reuseConsentConfirmation.confirmedBy, "project-owner");
  assert.equal(data.reuseConsentConfirmation.confirmedOn, "2026-12-03");
  for (const platform of ["naver", "kakao"]) {
    const entries = data.reviews.filter((review: PatientReviewRecord) => review.platform === platform);
    assert.ok(entries.every((review: PatientReviewRecord) => review.sourceVerified && review.excerpt && review.publicationApproved && review.consentConfirmed));
    assert.ok(entries.every((review: PatientReviewRecord) => /^[^*]\*\*\*$/.test(review.author)));
    assert.ok(entries.map((review: PatientReviewRecord) => review.text.ko).join(" ").split(/\s+/).length <= 25);
    assert.ok(entries.every((review: PatientReviewRecord) => !("rating" in review)));
  }
});
