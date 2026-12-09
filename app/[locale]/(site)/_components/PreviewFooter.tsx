import { getSettings } from "@yooniqpark/clinic-core/lib/settings";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { getPublicInformation } from "@/lib/public-information";
import { ClinicSocialLinks } from "@/components/ClinicSocialLinks";
import { NaverIcon } from "@/components/icons";

export async function PreviewFooter() {
  const t = await getTranslations("v2.footer");
  const tBrand = await getTranslations("brand");
  const chat = await getTranslations("chatbot");
  const s = await getSettings();
  const info = getPublicInformation(await getLocale());

  return (
    <footer className="border-t border-cream/10 bg-ink text-cream/70">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-4 lg:px-8 lg:py-20">
        {/* Brand col */}
        <div className="md:col-span-2">
          <Link prefetch={false} href="/home" className="flex items-center gap-3">
            <Image
              src="/logo-mark.svg"
              alt=""
              width={48}
              height={48}
              className="h-11 w-11 object-contain brightness-125"
            />
            <div className="leading-none">
              <p className="font-serif text-lg text-cream">{tBrand("name")}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.24em] text-cream/50">
                Sunshine Clinic
              </p>
            </div>
          </Link>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-cream/60">
            {t("tagline")}
          </p>
          <nav aria-label="Sunshine SNS" className="mt-5 flex flex-wrap items-center gap-2">
            <a href={s.naverBookingHref} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-cream/20 px-3 py-2 text-xs text-cream/90 transition hover:bg-cream/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream">
              <NaverIcon className="h-3.5 w-3.5 shrink-0" /><span>{chat("ctaNaverShort")}</span>
            </a>
            <ClinicSocialLinks placement="footer"
              className="inline-flex items-center gap-2 rounded-full border border-cream/20 px-3 py-2 text-xs text-cream/90 transition hover:bg-cream/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream" />
          </nav>
        </div>

        {/* Quick links */}
        <div>
          <p className="text-[10px] font-bold tracking-[0.24em] text-brand-soft">{t("menuHeading")}</p>
          <ul className="mt-5 space-y-2 text-sm">
            <li><Link prefetch={false} href="/about" className="hover:text-cream">{t("menu.about")}</Link></li>
            <li><Link prefetch={false} href="/treatments/lifting" className="hover:text-cream">{t("menu.treatments")}</Link></li>
            <li><Link prefetch={false} href="/community/notices" className="hover:text-cream">{t("menu.notices")}</Link></li>
            <li><Link prefetch={false} href="/community/prices" className="hover:text-cream">{t("menu.prices")}</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <p className="text-[10px] font-bold tracking-[0.24em] text-brand-soft">{t("contactHeading")}</p>
          <ul className="mt-5 space-y-3 text-sm">
            <li>
              <a href={s.phoneHref} className="block font-serif text-lg text-cream">
                {s.phone}
              </a>
            </li>
            <li className="text-xs leading-relaxed">
              {t("address1")}<br />
              {t("address2")}
            </li>
            <li className="text-xs leading-relaxed">
              {t("hoursWeekday")}<br />
              {t("hoursSat")}<br />
              {t("hoursClosed")}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream/10 py-6">
        <nav aria-label={info.title} className="mx-auto mb-3 flex max-w-7xl flex-wrap justify-center gap-x-5 gap-y-2 px-5 text-[11px] text-cream/60 lg:px-8">
          <Link prefetch={false} href="/community/contact#information-correction" className="hover:text-cream">{info.informationLink}</Link>
          <Link prefetch={false} href="/community/contact#privacy-contact" className="hover:text-cream">{info.privacyLink}</Link>
        </nav>
        <p className="mx-auto max-w-7xl px-5 text-center text-[10px] text-cream/40 lg:px-8">
          {t("business")}
        </p>
      </div>
    </footer>
  );
}
