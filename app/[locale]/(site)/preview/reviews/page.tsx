import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { PatientReviews } from "../../_components/PatientReviews";

export const metadata = { title: "Sunshine reviews · Local design preview", robots: { index: false, follow: false } };

export default async function PatientReviewPreview({ params }: { params: Promise<{ locale: string }> }) {
  if (process.env.NODE_ENV !== "development" || process.env.CLINIC_FACTORY_PREVIEW !== "true") notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  return <div className="pt-24"><PatientReviews locale={locale} preview /></div>;
}
