import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { NotFoundContent } from "@/lib/not-found-content";

export const metadata: Metadata = {
  title: { absolute: "페이지를 찾을 수 없습니다 | 선샤인의원" },
  robots: { index: false, follow: false },
};

export default async function NotFound() {
  const locale = await getLocale().catch(() => "ko");
  return <main><NotFoundContent locale={locale} /></main>;
}
