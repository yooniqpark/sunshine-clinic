/** Keep the clinic's existing typefaces; request only the current locale's body face. */
export function siteFontStylesheets(locale: string): string[] {
  const body = locale === "en" ? "Inter:wght@400;500;600;700"
    : locale === "ja" ? "Noto+Sans+JP:wght@400;500;700"
    : locale === "zh" ? "Noto+Sans+SC:wght@400;500;700" : null;
  const families = [body, "Cormorant+Garamond:wght@400;500;600;700", "Diphylleia", "Allura"]
    .filter((family): family is string => Boolean(family));
  return [
    // The former variable stylesheet returns 404. This is the working SUIT face.
    ...(!body ? ["https://cdn.jsdelivr.net/gh/sun-typeface/SUIT/fonts/static/woff2/SUIT.css"] : []),
    // Preserve the existing Korean/CJK serif fallback. CSS downloads a face only when used.
    "https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css",
    `https://fonts.googleapis.com/css2?${families.map(family => `family=${family}`).join("&")}&display=swap`,
  ];
}
