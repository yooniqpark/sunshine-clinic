import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale, getMessages } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { PreviewHeader } from "./(site)/_components/PreviewHeader";
import { PreviewFooter } from "./(site)/_components/PreviewFooter";
import { HomeClosing } from "./(site)/_components/HomeClosing";
import { SiteFooter } from "./(site)/_components/SiteFooter";
import { ChatWidget } from "@/components/ChatWidget";
import { ScrollToTop } from "@/components/ScrollToTop";
import { Analytics } from "@yooniqpark/clinic-core/components/Analytics";
import { NoDownloadGuard } from "@/components/NoDownloadGuard";
import { DocumentLanguage } from "@/components/DocumentLanguage";
import { getSettings } from "@yooniqpark/clinic-core/lib/settings";
import { ClinicContactProvider } from "@/components/ClinicContact";
import { ClinicJsonLd, WebSiteJsonLd } from "@yooniqpark/clinic-core/components/JsonLd";
import { SITE_URL, seoAlternates, localeUrl } from "@yooniqpark/clinic-core/lib/seo";
import { SiteFontStyles } from "@/components/SiteFontStyles";

const SEO_BY_LOCALE: Record<
  string,
  { title: string; description: string; keywords: string[] }
> = {
  ko: {
    title: "선샤인의원",
    description:
      "잠실새내 선샤인의원입니다. 울쎄라·써마지·슈링크·인모드 등 리프팅과 안티에이징·색소·여드름 진료를 안내합니다.",
    keywords: [
      "선샤인의원",
      "울쎄라 프라임",
      "써마지 FLX",
      "슈링크 유니버스",
      "인모드",
      "리프팅",
      "안티에이징",
      "리쥬란",
      "쥬베룩",
    ],
  },
  en: {
    title: "Sunshine Clinic",
    description:
      "Sunshine Clinic is a local skin clinic led by a practitioner with extensive university-hospital experience. Ulthera, Thermage, Shurink, and InMode for lifting, anti-aging, pigmentation, and acne care.",
    keywords: ["Sunshine Clinic", "Ulthera", "Thermage", "Shurink", "InMode", "lifting", "anti-aging"],
  },
  ja: {
    title: "Sunshine Clinic",
    description:
      "Sunshine Clinicは大学病院での豊富な臨床経験をもとに診療する地域クリニックです。ウルセラ・サーマジ・シュリンク・InModeなどプレミアム機器でリフティング・アンチエイジング・色素・ニキビをケアします。",
    keywords: ["Sunshine Clinic", "ウルセラ", "サーマジ", "シュリンク", "リフティング"],
  },
  zh: {
    title: "Sunshine Clinic",
    description:
      "Sunshine Clinic 是基于大学医院丰富临床经验开设的本地诊所。使用 Ulthera、Thermage、Shurink、InMode 等高端设备,提供提升、抗衰老、色素及痤疮护理。",
    keywords: ["Sunshine Clinic", "Ulthera", "Thermage", "提升", "抗衰老"],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const seo = SEO_BY_LOCALE[locale] ?? SEO_BY_LOCALE.ko;
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: seo.title,
      template: "%s | Sunshine Clinic",
    },
    description: seo.description,
    keywords: seo.keywords,
    applicationName: "Sunshine Clinic",
    alternates: seoAlternates(locale, ""),
    openGraph: {
      type: "website",
      siteName: "Sunshine Clinic",
      title: seo.title,
      description: seo.description,
      url: localeUrl(locale, ""),
      locale: locale === "ko" ? "ko_KR" : locale === "ja" ? "ja_JP" : locale === "zh" ? "zh_CN" : "en_US",
      images: [{ url: "/og.jpg", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [{ url: "/og.jpg", width: 1200, height: 630 }],
    },
    robots: { index: true, follow: true },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function PreviewLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages({ locale });
  const st = await getSettings();
  const contact = {
    phone: st.phone,
    phoneHref: st.phoneHref,
    kakaoHref: st.kakaoHref,
    naverBookingHref: st.naverBookingHref,
  };

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <DocumentLanguage locale={locale} />
      <SiteFontStyles locale={locale} />
      <ClinicContactProvider value={contact}>
      <div data-theme={locale} className={`theme-${locale} min-h-screen bg-cream text-ink antialiased`}>
        <ClinicJsonLd locale={locale} />
        <WebSiteJsonLd />
        <PreviewHeader />
        <main>{children}</main>
        <SiteFooter home={<HomeClosing contact={contact} />}>
          <PreviewFooter />
        </SiteFooter>

        <ChatWidget />
        <ScrollToTop />
        <Analytics />
        <NoDownloadGuard />
      </div>
      </ClinicContactProvider>
    </NextIntlClientProvider>
  );
}
