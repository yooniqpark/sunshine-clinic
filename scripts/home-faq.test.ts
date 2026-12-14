import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs/promises";
import path from "node:path";
import { buildHomeFaqItems, homeFaqStructuredData, HOME_FAQ_IDS, type HomeFaqFacts } from "../lib/home-faq";
import { seoJsonLd } from "../lib/site-seo";
import type { AppLocale } from "../i18n/routing";

const root = process.cwd();
const locales: AppLocale[] = ["ko", "en", "ja", "zh"];
const contact = {
  phone: "02-421-7588",
  phoneHref: "tel:024217588",
  naverBookingHref: "https://m.booking.naver.com/booking/13/bizes/1698236",
  kakaoHref: "https://pf.kakao.com/_xoVzwX",
};

async function fixture(locale: AppLocale) {
  const messages = JSON.parse(await fs.readFile(path.join(root, "messages", `${locale}.json`), "utf8"));
  const source = messages.homeFaq;
  const translate = (key: string, values: Record<string, string> = {}): string => {
    const value = key.split(".").reduce((current, part) => current?.[part], source);
    assert.equal(typeof value, "string", `${locale}: missing FAQ copy ${key}`);
    return value.replace(/\{(\w+)\}/g, (_: string, name: string) => {
      assert.equal(typeof values[name], "string", `${locale}: missing FAQ value ${name}`);
      return values[name];
    });
  };
  const facts: HomeFaqFacts = {
    weekdays: messages.v2.footer.hoursWeekday,
    saturday: messages.v2.footer.hoursSat,
    closed: messages.v2.footer.hoursClosed,
    address: messages.v2.location.address,
    directions: messages.v2.location.directions,
  };
  return { source, facts, translate, items: buildHomeFaqItems(locale, translate, facts, contact) };
}

test("all four home FAQs contain six localized visitor questions without another clinic's policies", async () => {
  for (const locale of locales) {
    const { source, items } = await fixture(locale);
    assert.deepEqual(items.map(item => item.id), HOME_FAQ_IDS);
    assert.equal(new Set(items.map(item => item.q)).size, 6);
    assert.ok(source.label.trim());
    for (const item of items) {
      assert.ok(item.q.trim());
      assert.ok(item.a.trim());
      assert.doesNotMatch(item.a, /\{\w+\}/);
      assert.doesNotMatch(item.a, /온결|치과|어반스퀘어|031-273|09:30|20:30|13:00|19:00|15:00/);
      if (locale !== "ko") assert.doesNotMatch(item.q + item.a + item.links.map(link => link.label).join(" "), /[가-힣]/);
    }
    assert.doesNotMatch(JSON.stringify(source), /\d\d:\d\d/, "FAQ must reuse existing hours instead of duplicating clock times");
  }
});

test("FAQ answers reuse visible hours, address, transport, paid parking and current contact data", async () => {
  for (const locale of locales) {
    const { items, facts, translate } = await fixture(locale);
    const item = (id: typeof HOME_FAQ_IDS[number]) => items.find(entry => entry.id === id)!;
    assert.ok(item("hours").a.includes(facts.weekdays));
    assert.ok(item("hours").a.includes(facts.saturday));
    assert.ok(item("holidays").a.includes(facts.closed));
    assert.ok(item("location").a.includes(facts.address));
    for (const direction of facts.directions) assert.ok(item("location").a.includes(direction));
    assert.ok(item("booking").a.includes(contact.phone));
    const revised = buildHomeFaqItems(locale, translate, {
      ...facts, weekdays: "UPDATED WEEKDAYS", saturday: "UPDATED SATURDAY", closed: "UPDATED CLOSURES", address: "UPDATED ADDRESS", directions: ["UPDATED ACCESS"],
    }, { ...contact, phone: "+82-2-0000-0000" });
    assert.ok(revised[0].a.includes("+82-2-0000-0000"));
    assert.ok(revised[1].a.includes("UPDATED WEEKDAYS"));
    assert.ok(revised[1].a.includes("UPDATED SATURDAY"));
    assert.ok(revised[2].a.includes("UPDATED CLOSURES"));
    assert.ok(revised[3].a.includes("UPDATED ADDRESS"));
    assert.ok(revised[3].a.includes("UPDATED ACCESS"));
  }
});

test("FAQ internal links retain the requested language and external channels stay safe", async () => {
  for (const locale of locales) {
    const { items } = await fixture(locale);
    const prefix = locale === "ko" ? "" : `/${locale}`;
    const links = items.flatMap(item => item.links);
    for (const suffix of ["/home#clinic-contact", "/community/notices", "/about#location", "/community/prices", "/community/events"]) {
      assert.ok(links.some(link => link.href === prefix + suffix));
    }
    assert.ok(links.some(link => link.href === contact.naverBookingHref && link.external));
    assert.ok(links.some(link => link.href === contact.kakaoHref && link.external));
    assert.ok(links.some(link => link.href === contact.phoneHref && !link.external));
    assert.ok(links.every(link => !link.href.includes("localhost")));
  }
  const { translate, facts } = await fixture("en");
  for (const href of ["javascript:alert(1)", "data:text/html,test", "http://example.test", "https://user:password@example.test", "not-a-url"]) {
    const items = buildHomeFaqItems("en", translate, facts, { ...contact, naverBookingHref: href, kakaoHref: href, phoneHref: "javascript:alert(1)" });
    assert.equal(items.flatMap(item => item.links).filter(link => link.external || link.href.startsWith("tel:")).length, 0);
  }
});

test("FAQ structured data matches the visible six answers and safely serializes dynamic text", async () => {
  for (const locale of locales) {
    const { items } = await fixture(locale);
    const schema = homeFaqStructuredData(locale, items, "https://example.test");
    assert.equal(schema["@type"], "FAQPage");
    assert.equal(schema["@id"], `https://example.test${locale === "ko" ? "" : `/${locale}`}/home#faq`);
    assert.equal(schema.inLanguage, locale === "zh" ? "zh-CN" : locale);
    assert.deepEqual(schema.mainEntity.map(item => [item.name, item.acceptedAnswer.text]), items.map(item => [item.q, item.a]));
    const hostile = items.map(item => ({ ...item, a: item.a + "</script><script>alert(1)</script>" }));
    const serialized = seoJsonLd(homeFaqStructuredData(locale, hostile));
    assert.doesNotMatch(serialized, /<script|<\/script/);
    assert.equal(JSON.parse(serialized).mainEntity[0].acceptedAnswer.text, hostile[0].a);
  }
});

test("the home FAQ follows reviews and uses a no-JavaScript accessible ruled accordion", async () => {
  const page = await fs.readFile(path.join(root, "app/[locale]/(site)/home/page.tsx"), "utf8");
  const component = await fs.readFile(path.join(root, "app/[locale]/(site)/_components/HomeFaq.tsx"), "utf8");
  const css = await fs.readFile(path.join(root, "app/[locale]/(site)/_components/HomeFaq.module.css"), "utf8");
  assert.equal(page.match(/<HomeFaq\b/g)?.length, 1);
  assert.ok(page.indexOf("<PatientReviews") < page.indexOf("<HomeFaq"));
  assert.match(component, /id="faq"/);
  assert.match(component, /aria-labelledby="home-faq-title"/);
  assert.match(component, /<h2 id="home-faq-title" lang="en"/);
  assert.match(component, /<details/);
  assert.match(component, /<summary/);
  assert.doesNotMatch(component, /["']use client["']|useState|useEffect|onClick|<details[^>]*\b(?:open|name)=/);
  assert.doesNotMatch(component, /lib\/data|<iframe|<img|<video|@yooniqpark\/clinic-core\/components\/JsonLd/);
  assert.match(component, /seoJsonLd\(homeFaqStructuredData\(locale, items\)\)/);
  assert.match(component, /rel: "noopener noreferrer"/);
  assert.match(css, /\.85fr/);
  assert.match(css, /1\.15fr/);
  assert.match(css, /max-width: 740px/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(css, /\.item\[open\] \.question::after/);
  assert.match(css, /focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /--sunshine-cream/);
});
