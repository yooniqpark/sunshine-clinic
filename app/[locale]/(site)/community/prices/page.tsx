import { getTranslations, setRequestLocale } from "next-intl/server";
import { Reveal } from "@/components/Reveal";
import { pageSeo, truncateDescription } from "@yooniqpark/clinic-core/lib/seo";
import { Link } from "@/i18n/navigation";
import { getPublicInformation } from "@/lib/public-information";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "v2.prices" });
  return pageSeo({
    locale,
    path: "/community/prices",
    title: t("title"),
    description: truncateDescription(t("desc")),
  });
}

type FeeRow = { label: string; basis: string; amount: string };
type FeeSection = { heading: string; rows: FeeRow[] };

export default async function PricesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("v2.prices");
  const sections = t.raw("sections") as FeeSection[];
  const notes = t.raw("notes") as string[];
  const freeLabel = t("free");
  const info = getPublicInformation(locale);

  return (
    <>
      <section className="bg-ink py-24 text-cream lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <p className="text-[10px] font-bold tracking-[0.35em] text-brand-soft">
            {t("kicker")}
          </p>
          <h1 className="mt-4 font-title text-4xl leading-tight lg:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-cream/60 lg:text-base">
            {t("desc")}
          </p>
        </div>
      </section>

      <section className="bg-cream py-16 lg:py-24">
        <div className="mx-auto max-w-5xl px-5 lg:px-8">
          <Reveal>
            <div className="overflow-hidden rounded-3xl border border-line bg-white">
              <table className="w-full table-fixed text-left">
                <caption className="sr-only">{t("title")}</caption>
                <colgroup><col className="w-[43%]" /><col className="w-[28%]" /><col className="w-[29%]" /></colgroup>
                <thead className="border-b border-line bg-sand/40 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft">
                  <tr>
                    <th scope="col" className="px-6 py-4 sm:px-8">{t("colItem")}</th>
                    <th scope="col" className="py-4 text-center">{t("colBasis")}</th>
                    <th scope="col" className="px-6 py-4 text-right sm:px-8">{t("colAmount")}</th>
                  </tr>
                </thead>
                {sections.map((section, sectionIndex) => (
                  <tbody key={section.heading} aria-labelledby={`fee-section-${sectionIndex}`} className="border-t border-line">
                    <tr><th id={`fee-section-${sectionIndex}`} scope="rowgroup" colSpan={3} className="px-6 pb-3 pt-6 sm:px-8 sm:pt-7">
                      <h2 className="font-serif text-lg font-normal tracking-tight text-brand-dark sm:text-xl">{section.heading}</h2>
                    </th></tr>
                      {section.rows.map((row, i) => (
                        <tr
                          key={`${row.label}-${i}`}
                          className={i === section.rows.length - 1 ? "[&>*]:pb-6 sm:[&>*]:pb-7" : ""}
                        >
                          <th scope="row" className="px-6 py-1 align-top text-sm font-normal leading-relaxed text-ink sm:px-8 sm:text-base">
                            {row.label || <span className="sr-only">{section.rows.slice(0, i).reverse().find(previous => previous.label)?.label || section.heading}</span>}
                          </th>
                          <td className="py-1 text-center align-top text-xs text-ink-soft sm:text-sm">
                            {row.basis}
                          </td>
                          <td
                            className={`px-6 py-1 text-right align-top text-sm font-semibold tabular-nums sm:px-8 sm:text-base ${
                              row.amount === freeLabel ? "text-brand-dark" : "text-ink"
                            }`}
                          >
                            {row.amount}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                ))}
              </table>
            </div>
          </Reveal>

          <div className="mt-8 space-y-3 rounded-2xl bg-ink/5 px-6 py-5 text-xs leading-relaxed text-ink-soft">
            {notes.map((n, i) => (
              <p key={i}>· {n}</p>
            ))}
            <p className="pt-2 text-[11px] text-ink-soft/80">{t("footer")}</p>
            <p><Link href="/community/contact#information-correction" prefetch={false} className="underline underline-offset-4 hover:text-ink">{info.correctionFromPrices}</Link></p>
          </div>
        </div>
      </section>
    </>
  );
}
