import { getTranslations } from "next-intl/server";
import { getSettings, phoneVars } from "@yooniqpark/clinic-core/lib/settings";
import { buildHomeFaqItems, homeFaqStructuredData, HOME_FAQ_HEADING } from "@/lib/home-faq";
import { seoJsonLd } from "@/lib/site-seo";
import type { AppLocale } from "@/i18n/routing";
import styles from "./HomeFaq.module.css";

export async function HomeFaq({ locale }: { locale: AppLocale }) {
  const [t, footer, location, contact] = await Promise.all([
    getTranslations({ locale, namespace: "homeFaq" }),
    getTranslations({ locale, namespace: "v2.footer" }),
    getTranslations({ locale, namespace: "v2.location" }),
    getSettings(),
  ]);
  const items = buildHomeFaqItems(locale, t, {
    weekdays: footer("hoursWeekday"),
    saturday: footer("hoursSat"),
    closed: footer("hoursClosed"),
    address: location("address"),
    directions: location.raw("directions") as string[],
  }, {
    phone: locale === "ko" ? contact.phone : phoneVars(contact.phone).phoneIntl,
    phoneHref: contact.phoneHref,
    naverBookingHref: contact.naverBookingHref,
    kakaoHref: contact.kakaoHref,
  });

  return (
    <section id="faq" data-home-faq data-locale={locale} aria-labelledby="home-faq-title" className={styles.section}>
      <div className={styles.frame}>
        <header className={styles.heading}>
          <p className={styles.label}>{t("label")}</p>
          <h2 id="home-faq-title" lang="en" className={styles.title}>
            {HOME_FAQ_HEADING.split(" ").map((word, index) => <span key={word}>{index > 0 ? " " : ""}{word}</span>)}
          </h2>
        </header>
        <div className={styles.list}>
          {items.map(item => (
            <details key={item.id} id={`faq-${item.id}`} className={styles.item}>
              <summary className={styles.question}>{item.q}</summary>
              <div className={styles.answer}>
                <p data-faq-answer>{item.a}</p>
                {item.links.length > 0 && (
                  <p className={styles.links}>
                    {item.links.map(link => (
                      <a
                        key={link.href}
                        href={link.href}
                        {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      >
                        {link.label}
                      </a>
                    ))}
                  </p>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: seoJsonLd(homeFaqStructuredData(locale, items)) }} />
    </section>
  );
}
