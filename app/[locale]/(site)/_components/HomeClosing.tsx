import { getLocale, getTranslations } from "next-intl/server";
import { getPublicInformation } from "@/lib/public-information";
import { CLINIC_SOCIAL_LINKS } from "@/lib/clinic-social";
import { Link } from "@/i18n/navigation";
import type { ClinicContact } from "@/components/ClinicContact";
import { ArrowUpRightIcon, BlogIcon, CalendarIcon, InstagramIcon, KakaoIcon, NaverIcon, PhoneIcon, PinIcon, YouTubeIcon } from "@/components/icons";
import { clinicConfig } from "@/clinic.config";
import { ClinicSocialLinks } from "@/components/ClinicSocialLinks";
import { HomeClosingScene } from "./HomeClosingScene";
import styles from "./HomeClosing.module.css";

const treatments = [
  { key: "lifting", slug: "lifting" },
  { key: "antiAging", slug: "anti-aging" },
  { key: "whitening", slug: "whitening" },
  { key: "acne", slug: "acne" },
  { key: "skinDisease", slug: "skin-disease" },
] as const;

const socialIcons = { youtube: YouTubeIcon, instagram: InstagramIcon };

export async function HomeClosing({ contact }: { contact: ClinicContact }) {
  const [t, home, footer, nav] = await Promise.all([
    getTranslations("homeClosing"),
    getTranslations("v2.home"),
    getTranslations("v2.footer"),
    getTranslations("v2.header"),
  ]);
  const mapHref = `https://map.naver.com/p/search/${encodeURIComponent(clinicConfig.location.mapQuery)}`;
  const info = getPublicInformation(await getLocale());

  return (
    <HomeClosingScene>
      <section id="care" className={styles.care} aria-labelledby="closing-care-title">
        <div className={styles.careFrame}>
          <p className={styles.eyebrow}>THE SUNSHINE WAY</p>
          <h2 id="closing-care-title" className={styles.display}>
            <span>FIND YOUR</span>
            <span>SUNSHINE</span>
          </h2>
          <div className={styles.careContent}>
            <div className={styles.careNote}>
              <span className={styles.eyebrow}>CARE, JUST FOR YOU</span>
              <p>{t("careNote")}</p>
            </div>
            <nav className={styles.treatments} aria-label={t("treatmentNavigation")}>
              {treatments.map(({ key, slug }, index) => (
                <Link prefetch={false} key={slug} href={`/treatments/${slug}`}>
                  <span className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
                  <span>{nav(`cols.${key}`)}</span>
                  <ArrowUpRightIcon />
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <footer id="book" className={styles.contact} aria-labelledby="closing-contact-title">
        <span id="clinic-contact" className={styles.contactAnchor} aria-hidden="true" />
        <div className={styles.contactFrame} data-home-contact-frame>
          <div className={styles.contactIntro}>
            <div className={styles.contactCopy}>
              <p className={styles.eyebrow}>A LITTLE CLOSER TO YOU</p>
              <h2 id="closing-contact-title">{t("contactTitle")}</h2>
              <p className={styles.contactDescription}>{home("ctaDesc")}</p>
            </div>
            <div className={styles.contactLinks}>
              <div className={styles.actions} data-consultation-actions>
                <a href={contact.naverBookingHref} target="_blank" rel="noopener noreferrer" data-consultation-channel="naver">
                  <span className={styles.icon}><NaverIcon /></span>
                  <span>{home("ctaNaver")}</span>
                  <ArrowUpRightIcon />
                </a>
                <a href={contact.phoneHref} data-consultation-channel="phone">
                  <span className={styles.icon}><PhoneIcon /></span>
                  <span>{contact.phone}</span>
                  <ArrowUpRightIcon />
                </a>
                {CLINIC_SOCIAL_LINKS.map(({ id, label, href }) => {
                  const Icon = socialIcons[id];
                  return (
                    <a key={id} href={href} target="_blank" rel="noopener noreferrer" data-consultation-channel={id}>
                      <span className={styles.icon}><Icon /></span>
                      <span>{label}</span>
                      <ArrowUpRightIcon />
                    </a>
                  );
                })}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Native navigation lets middleware switch the locale cookie before the Korean-only journal redirect. */}
                <a href="/ko/journal" hrefLang="ko" data-consultation-channel="blog">
                  <span className={styles.icon}><BlogIcon /></span>
                  <span>{t("blogLabel")}</span>
                  <ArrowUpRightIcon />
                </a>
              </div>
              <div className={styles.hours}>
                <p>{footer("hoursWeekday")}</p>
                <p>{footer("hoursSat")} · {footer("hoursClosed")}</p>
              </div>
            </div>
          </div>
          <p className={styles.contactDisplay} aria-hidden="true">BEGIN WITH CARE</p>
          <div className={styles.bottom}>
            <Link prefetch={false} href="/home" className={styles.wordmark}>SUNSHINE <small>SKIN CLINIC</small></Link>
            <nav aria-label={t("footerNavigation")}>
              <Link prefetch={false} href="/about">{footer("menu.about")}</Link>
              <Link prefetch={false} href="/community/prices">{footer("menu.prices")}</Link>
              <a href={contact.kakaoHref} target="_blank" rel="noopener noreferrer">Kakao</a>
              <a href={contact.naverBookingHref} target="_blank" rel="noopener noreferrer">Naver</a>
              <ClinicSocialLinks placement="footer" className={styles.socialLink} />
            </nav>
          </div>
          <p className={styles.business}>{footer("business")}</p>
          <nav aria-label={info.title} className="mt-3 flex flex-wrap gap-x-5 gap-y-2 px-5 text-[11px] opacity-70 md:px-6 xl:px-7">
            <Link prefetch={false} href="/community/contact#information-correction">{info.informationLink}</Link>
            <Link prefetch={false} href="/community/contact#privacy-contact">{info.privacyLink}</Link>
          </nav>
        </div>
      </footer>

      <aside className={styles.rail} data-home-rail aria-label={t("clinicInformation")}>
        <div className={styles.railInner} data-home-rail-inner>
          <Link prefetch={false} className={styles.railLink} href="/about">
            <span className={styles.icon}><ArrowUpRightIcon /></span>
            <span><strong>{nav("nav.about")}</strong><small>THE SUNSHINE WAY</small></span>
          </Link>
          <div className={styles.railCard}>
            <span className={styles.eyebrow}>MORE FROM SUNSHINE</span>
            <h3>{t("newsTitle")}</h3>
            <Link prefetch={false} href="/community/events" className={styles.railAction}>
              <span>{nav("items.events")}</span><ArrowUpRightIcon />
            </Link>
            <Link prefetch={false} href="/community/notices" className={styles.railAction}>
              <span>{footer("menu.notices")}</span><ArrowUpRightIcon />
            </Link>
          </div>
          <div className={`${styles.railCard} ${styles.railAddress}`}>
            <span className={styles.eyebrow}>COME SAY HELLO</span>
            <h3>{t("visitTitle")}</h3>
            <p className={styles.address}>{footer("address1")} {footer("address2")}</p>
            <a href={mapHref} target="_blank" rel="noopener noreferrer" className={styles.railAction}>
              <span>{t("mapLabel")}</span><PinIcon />
            </a>
          </div>
          <div className={styles.railChannels}>
            <a href={contact.kakaoHref} target="_blank" rel="noopener noreferrer" aria-label={t("kakaoLabel")}><KakaoIcon /></a>
            <a href={contact.naverBookingHref} target="_blank" rel="noopener noreferrer" aria-label={home("ctaNaver")}><CalendarIcon /></a>
            <a href={contact.phoneHref} aria-label={contact.phone}><PhoneIcon /></a>
          </div>
        </div>
      </aside>
    </HomeClosingScene>
  );
}
