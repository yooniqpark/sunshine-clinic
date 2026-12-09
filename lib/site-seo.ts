import { clinicConfig } from "../clinic.config";
import type { AppLocale } from "../i18n/routing";

export const DIRECTOR_ANCHOR = "kim-byunghyun";
export const DIRECTOR_PERSON_PATH = `/about#${DIRECTOR_ANCHOR}`;

export function directorPersonId(site: string) {
  return new URL(DIRECTOR_PERSON_PATH, site).href;
}

export function publicLocalePath(locale: string, path: string) {
  return `${locale === "ko" ? "" : `/${locale}`}${path}`;
}

export function siteOrigin() {
  return new URL(process.env.SITE_URL || clinicConfig.siteUrl).origin;
}

export const HREFLANG: Record<AppLocale, string> = { ko: "ko", en: "en", ja: "ja", zh: "zh-CN" };

export function pageLanguages(path: string, locales: readonly AppLocale[], site = siteOrigin()) {
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[HREFLANG[locale]] = new URL(publicLocalePath(locale, path), site).href;
  if (locales.includes("ko")) languages["x-default"] = new URL(path, site).href;
  return languages;
}

/** Use only persisted dates; static copy has no invented deployment timestamp. */
export function savedLastModified(value: string | null | undefined): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return undefined;
  const day = new Date(value.slice(0, 10)), date = new Date(value);
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== value.slice(0, 10) || !Number.isFinite(date.getTime())) return undefined;
  return date;
}

export function directorPersonData(locale: string, copy: { name: string; role: string; bio: string; history: string[] }, site = siteOrigin()) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": directorPersonId(site),
    name: copy.name,
    jobTitle: copy.role,
    url: new URL(publicLocalePath(locale, DIRECTOR_PERSON_PATH), site).href,
    image: new URL("/team/kim-2000.webp", site).href,
    description: [copy.bio, ...copy.history].filter(Boolean).join("; "),
    worksFor: { "@id": new URL("/#clinic", site).href },
  };
}

export function seoJsonLd(value: object) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}
