import { getTranslations, setRequestLocale } from "next-intl/server";
import { EventsBoard, type EventEntry } from "./EventsBoard";
import { pageSeo } from "@yooniqpark/clinic-core/lib/seo";
import { getDecemberEvent } from "@/lib/december-event";
import { koreanCalendarDate } from "@/lib/event-period";
import { getJanuaryEvent, JANUARY_EVENT_POSTER_SIZE, JANUARY_EVENT_SLUG } from "@/lib/january-event";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "v2.events" });
  return pageSeo({ locale, path: "/community/events", title: t("title") });
}

export default async function EventsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("v2.events");
  const items = (t.raw("items") as EventEntry[]).filter((item) => item.published !== false);
  const december = getDecemberEvent(locale);
  items.unshift({
    tag: "EVENT", slug: "december-winter-2026", date: december.period,
    title: december.title, excerpt: december.subtitle, body: [december.closingCopy],
    images: [{ src: december.poster, label: december.posterAlt, width: 1129, height: 1393 }],
  });
  const january = getJanuaryEvent(locale);
  items.unshift({
    tag: "EVENT", slug: JANUARY_EVENT_SLUG, date: january.period,
    title: january.title, excerpt: january.subtitle, body: [],
    images: [{ src: january.poster, label: january.posterAlt, ...JANUARY_EVENT_POSTER_SIZE }],
  });
  const openTag = t("tagOpen");
  const asOfDate = koreanCalendarDate(new Date());

  return (
    <>
      <section className="bg-ink py-24 text-cream lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <p className="text-[10px] font-bold tracking-[0.35em] text-brand-soft">
            {t("kicker")}
          </p>
          <h1 className="mt-4 font-title text-4xl leading-tight lg:text-6xl">
            {t("title")}
          </h1>
        </div>
      </section>

      <section className="bg-cream py-16 lg:py-24">
        <div className="mx-auto max-w-5xl px-5 lg:px-8">
          <EventsBoard items={items} openTag={openTag} asOfDate={asOfDate} />
        </div>
      </section>
    </>
  );
}
