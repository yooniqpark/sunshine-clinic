import { siteFontStylesheets } from "@/lib/site-fonts";

/** The locale layout changes on client navigation; the root layout is retained. */
export function SiteFontStyles({ locale }: { locale: string }) {
  return siteFontStylesheets(locale).map(href => (
    <link key={href} rel="stylesheet" href={href} precedence="clinic-fonts" />
  ));
}
