import koDevices from "../content/devices-ko.json";
import { getConcern, getConcernsByCategory } from "./concerns";
import { getDevice, type DeviceDetail } from "./devices";
import type { AppLocale } from "../i18n/routing";

export const TREATMENT_CATEGORIES = ["lifting", "anti-aging", "whitening", "acne", "skin-disease"] as const;
export const STATIC_SITE_ROUTES = [
  { path: "/home", changeFrequency: "weekly", priority: 1 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/community/events", changeFrequency: "weekly", priority: 0.6 },
  { path: "/community/notices", changeFrequency: "weekly", priority: 0.5 },
  { path: "/community/prices", changeFrequency: "monthly", priority: 0.5 },
  { path: "/community/contact", changeFrequency: "monthly", priority: 0.5 },
] as const;

/** Existing device routes plus the approved concern menu; unused legacy copy stays unadvertised. */
export function treatmentSitemapRoutes() {
  const routes: { path: string; changeFrequency: "monthly"; priority: number }[] = [];
  for (const category of TREATMENT_CATEGORIES) {
    routes.push({ path: `/treatments/${category}`, changeFrequency: "monthly", priority: 0.8 });
    const slugs = new Set(Object.values(koDevices as Record<string, DeviceDetail>).filter(device => device.category === category).map(device => device.slug));
    for (const concern of getConcernsByCategory("ko", category)) if (concern.category === category) slugs.add(concern.slug);
    for (const slug of slugs) routes.push({ path: `/treatments/${category}/${slug}`, changeFrequency: "monthly", priority: 0.6 });
  }
  return routes;
}

export function hasLocalizedSitemapRoute(locale: AppLocale, path: string) {
  // This dedicated four-language selection page does not use the legacy concern category.
  if (path === "/treatments/anti-aging/filler") return true;
  const match = /^\/treatments\/([^/]+)\/([^/]+)$/.exec(path);
  if (!match) return true;
  const [, category, slug] = match;
  const device = getDevice(locale, slug);
  const concern = getConcern(locale, slug);
  return device?.category === category || concern?.category === category;
}
