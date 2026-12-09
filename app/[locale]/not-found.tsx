import { getLocale } from "next-intl/server";
import { NotFoundContent } from "@/lib/not-found-content";

export default async function LocalizedNotFound() {
  const locale = await getLocale().catch(() => "ko");
  return <NotFoundContent locale={locale} />;
}
