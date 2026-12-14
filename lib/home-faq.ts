import type { AppLocale } from "../i18n/routing";
import { publicLocalePath, siteOrigin } from "./site-seo";

export const HOME_FAQ_IDS = ["booking", "hours", "holidays", "location", "inquiry", "prices"] as const;
export const HOME_FAQ_HEADING = "FREQUENTLY ASKED QUESTIONS";

type FaqLink = { label: string; href: string; external?: boolean };
export type HomeFaqItem = { id: typeof HOME_FAQ_IDS[number]; q: string; a: string; links: FaqLink[] };
export type HomeFaqFacts = {
  weekdays: string;
  saturday: string;
  closed: string;
  address: string;
  directions: string[];
};
type FaqContact = { phone: string; phoneHref: string; naverBookingHref: string; kakaoHref: string };
type FaqText = (key: string, values?: Record<string, string>) => string;

function publicLink(href: string) {
  try {
    const url = new URL(href);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** The same translated opening hours and location already shown on the site. */
export function buildHomeFaqItems(locale: AppLocale, t: FaqText, facts: HomeFaqFacts, contact: FaqContact): HomeFaqItem[] {
  const internal = (path: string, label: string): FaqLink => ({ href: publicLocalePath(locale, path), label: t(label) });
  const naver: FaqLink[] = publicLink(contact.naverBookingHref)
    ? [{ label: t("links.booking"), href: contact.naverBookingHref, external: true }]
    : [];
  const kakao: FaqLink[] = publicLink(contact.kakaoHref)
    ? [{ label: t("links.kakao"), href: contact.kakaoHref, external: true }]
    : [];
  const phone: FaqLink[] = /^tel:[+\d][\d().\s-]*$/.test(contact.phoneHref)
    ? [{ label: contact.phone, href: contact.phoneHref }]
    : [];
  const values = {
    booking: { phone: contact.phone },
    hours: { weekdays: facts.weekdays, saturday: facts.saturday },
    holidays: { closed: facts.closed },
    location: { address: facts.address, directions: facts.directions.join(" · ") },
  };
  const links: Record<typeof HOME_FAQ_IDS[number], FaqLink[]> = {
    booking: [...naver, ...phone],
    hours: [internal("/home#clinic-contact", "links.hours")],
    holidays: [internal("/community/notices", "links.notices")],
    location: [internal("/about#location", "links.location")],
    inquiry: [...kakao, ...phone],
    prices: [internal("/community/prices", "links.prices"), internal("/community/events", "links.events")],
  };
  return HOME_FAQ_IDS.map(id => ({
    id,
    q: t(`${id}.question`),
    a: t(`${id}.answer`, id in values ? values[id as keyof typeof values] : undefined),
    links: links[id],
  }));
}

export function homeFaqStructuredData(locale: AppLocale, items: readonly HomeFaqItem[], site = siteOrigin()) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": new URL(publicLocalePath(locale, "/home#faq"), site).href,
    inLanguage: locale === "zh" ? "zh-CN" : locale,
    mainEntity: items.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}
