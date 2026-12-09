import { getSettings } from "@yooniqpark/clinic-core/lib/settings";
import { pageSeo } from "@yooniqpark/clinic-core/lib/seo";
import { setRequestLocale } from "next-intl/server";
import { getPublicInformation } from "@/lib/public-information";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const copy = getPublicInformation(locale);
  return pageSeo({ locale, path: "/community/contact", title: copy.title, description: copy.description });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const copy = getPublicInformation(locale), settings = await getSettings();
  const sections = [
    { id: "treatment-inquiry", title: copy.treatmentTitle, body: copy.treatmentBody },
    { id: "information-correction", title: copy.correctionTitle, body: copy.correctionBody },
    { id: "privacy-contact", title: copy.privacyTitle, body: copy.privacyBody },
  ];
  return (
    <>
      <section className="bg-ink py-24 text-cream lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <p className="text-[10px] tracking-[0.35em] text-brand-soft">CONTACT</p>
          <h1 className="mt-4 font-title text-4xl leading-tight lg:text-5xl">{copy.title}</h1>
          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-cream/60 lg:text-base">{copy.description}</p>
        </div>
      </section>
      <div className="bg-cream py-16 lg:py-24">
        <div className="mx-auto max-w-5xl space-y-8 px-5 lg:px-8">
          {sections.map(section => (
            <section key={section.id} id={section.id} aria-labelledby={section.id + "-title"} className="scroll-mt-28 rounded-3xl border border-line bg-white p-6 sm:p-8">
              <h2 id={section.id + "-title"} className="font-title text-2xl text-ink">{section.title}</h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-soft">{section.body}</p>
              <div className="mt-6 flex flex-wrap gap-3 text-sm">
                {settings.phoneHref && <a href={settings.phoneHref} className="rounded-full bg-ink px-5 py-3 text-cream">{copy.phone} · {settings.phone}</a>}
                {settings.kakaoHref && <a href={settings.kakaoHref} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-5 py-3 text-ink">{copy.kakao}</a>}
                {section.id === "treatment-inquiry" && settings.naverBookingHref && <a href={settings.naverBookingHref} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-5 py-3 text-ink">{copy.booking}</a>}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
