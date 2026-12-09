import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { DIRECTOR_PERSON_PATH, directorPersonData, directorPersonId, pageLanguages, savedLastModified, seoJsonLd } from "../lib/site-seo";
import { hasLocalizedSitemapRoute, STATIC_SITE_ROUTES, treatmentSitemapRoutes } from "../lib/sitemap-routes";
import { commonSecurityHeaders, publicSecurityRules } from "../lib/security-headers";
import { NotFoundContent } from "../lib/not-found-content";

test("sitemap advertises approved menu concerns without promoting unused legacy entries", () => {
  const paths = treatmentSitemapRoutes().map(route => route.path);
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.includes("/treatments/skin-disease/atopy"));
  assert.ok(paths.includes("/treatments/skin-disease/hair-loss"));
  assert.ok(paths.includes("/treatments/lifting/ellanse"));
  assert.ok(paths.includes("/treatments/whitening/secret-rf"));
  assert.ok(paths.includes("/treatments/anti-aging/filler"));
  assert.ok(!paths.includes("/treatments/anti-aging/exosome"));
  assert.ok(!paths.includes("/treatments/whitening/ota-cafe"));
  assert.ok(STATIC_SITE_ROUTES.some(route => route.path === "/community/contact"));
});

test("sitemap language codes match page metadata and exclude nonexistent locale/category routes", () => {
  const languages = pageLanguages("/about", ["ko", "en", "ja", "zh"], "https://example.test");
  assert.deepEqual(languages, { ko: "https://example.test/about", en: "https://example.test/en/about", ja: "https://example.test/ja/about", "zh-CN": "https://example.test/zh/about", "x-default": "https://example.test/about" });
  assert.equal(hasLocalizedSitemapRoute("ko", "/treatments/skin-disease/atopy"), true);
  assert.equal(hasLocalizedSitemapRoute("en", "/treatments/not-a-category/ulthera-prime"), false);
  assert.equal(hasLocalizedSitemapRoute("ja", "/treatments/lifting/not-a-device"), false);
  for (const locale of ["ko", "en", "ja", "zh"] as const) assert.equal(hasLocalizedSitemapRoute(locale, "/treatments/anti-aging/filler"), true);
  for (const route of treatmentSitemapRoutes()) for (const locale of ["ko", "en", "ja", "zh"] as const) assert.equal(hasLocalizedSitemapRoute(locale, route.path), true, `${locale}: ${route.path}`);
  assert.equal(pageLanguages("/about", ["en"], "https://example.test")["x-default"], undefined);
});

test("lastmod preserves actual saved timestamps and does not turn malformed dates into current dates", () => {
  assert.equal(savedLastModified("2026-12-05T05:30:16.015Z")?.toISOString(), "2026-12-05T05:30:16.015Z");
  for (const value of [null, undefined, "", "not-a-date", "2026-02-30", "2026-99-12", "2026-12-08 arbitrary text"]) assert.equal(savedLastModified(value), undefined);
});

test("visible director copy maps to a stable person/clinic ID without classifying career notes as credentials", () => {
  const copy = { name: "김병현", role: "대표원장", bio: "표시된 소개", history: ["표시된 경력", "</script><script>unsafe</script>"] };
  const ko = directorPersonData("ko", copy, "https://example.test"), en = directorPersonData("en", copy, "https://example.test");
  assert.equal(ko["@id"], "https://example.test" + DIRECTOR_PERSON_PATH);
  assert.equal(en["@id"], directorPersonId("https://example.test"));
  assert.equal(en.url, "https://example.test/en" + DIRECTOR_PERSON_PATH);
  assert.equal(ko.worksFor["@id"], "https://example.test/#clinic");
  assert.equal(ko.name, copy.name); assert.ok(ko.description.includes(copy.history[0]));
  assert.ok(!seoJsonLd(ko).includes("<")); assert.equal(JSON.parse(seoJsonLd(ko)).name, copy.name);
  assert.doesNotMatch(seoJsonLd(ko), /hasCredential|EducationalOccupationalCredential|alumniOf/);
});

test("public security policy preserves same-origin previews and does not constrain scripts/fonts/media", () => {
  const headers = Object.fromEntries(commonSecurityHeaders().map(header => [header.key, header.value]));
  assert.equal(headers["X-Content-Type-Options"], "nosniff");
  assert.equal(headers["X-Frame-Options"], "SAMEORIGIN");
  assert.equal(headers["Content-Security-Policy"], "frame-ancestors 'self'");
  assert.doesNotMatch(headers["Content-Security-Policy"], /script-src|font-src|frame-src|connect-src|default-src/);
  const hsts = publicSecurityRules().find(rule => rule.headers.some(header => header.key === "Strict-Transport-Security"));
  assert.ok(hsts?.has?.some(condition => condition.type === "host"));
  assert.ok(hsts?.has?.some(condition => condition.type === "header" && condition.key === "x-forwarded-proto" && condition.value === "https"));
  assert.doesNotMatch(hsts?.headers[0].value || "", /includeSubDomains|preload/);
});

test("branded 404 content supplies localized working navigation without client state or automatic prefetch", () => {
  const ko = renderToStaticMarkup(<NotFoundContent />), ja = renderToStaticMarkup(<NotFoundContent locale="ja" />);
  assert.match(ko, /선샤인의원/); assert.match(ko, /<h1[^>]*>페이지를 찾을 수 없습니다<\/h1>/);
  assert.match(ko, /href="\/home"/); assert.match(ko, /href="\/treatments\/lifting"/);
  assert.match(ja, /href="\/ja\/home"/); assert.doesNotMatch(ko, /<script|<iframe|<form/);
});

test("Next config retains blog rewrites and immutable media caching alongside the legacy inquiry redirect", async () => {
  const { default: config } = await import("../next.config");
  const headers = await config.headers!();
  assert.ok(headers.some(rule => rule.source === "/:path*" && rule.headers.some(header => header.key === "X-Frame-Options" && header.value === "SAMEORIGIN")));
  for (const source of ["/clinic/hero-2400-v1.mp4", "/clinic/hero-1920-v1.mp4", "/clinic/hero-poster-v1.webp"]) assert.ok(headers.some(rule => rule.source === source && rule.headers.some(header => header.key === "Cache-Control" && header.value.includes("immutable"))));
  const rewrites = await config.rewrites!();
  assert.ok(!Array.isArray(rewrites));
  if (!Array.isArray(rewrites)) assert.equal(rewrites.beforeFiles?.length, 8);
  const redirects = await config.redirects!();
  assert.ok(redirects.some(rule => rule.source === "/care/treatments/laser-hair-removal" && rule.destination === "/community/contact#treatment-inquiry" && rule.permanent));
  const webpack = config.webpack!({ context: process.cwd(), resolve: { alias: { existing: "retained" } } }, {} as never);
  assert.equal(webpack.resolve.alias.existing, "retained");
  assert.ok(webpack.resolve.alias["@clinic/app"].endsWith("/clinic/index.ts"));
});
