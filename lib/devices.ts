import koData from "@/content/devices-ko.json";
import enData from "@/content/devices-en.json";
import jaData from "@/content/devices-ja.json";
import zhData from "@/content/devices-zh.json";
import type { Locale } from "@/lib/site-content";

export type DeviceDetail = {
  slug: string;
  category: string;
  name: string;
  tagline: string;
  intro: string;
  introBody?: string;
  manufacturer: string;
  tech: string[];
  highlightStat: { value: string; label: string };
  features: { title: string; body: string }[];
  howItWorks: string;
  recommendedFor: string[];
  faq: { q: string; a: string }[];
};

export type DeviceMarketingMeta = {
  englishName: string;
  featureKeywords: [string, string, string, string];
};

const DEVICE_MARKETING: Record<string, DeviceMarketingMeta> = {
  "ulthera-prime": {
    englishName: "ULTHERA PRIME",
    featureKeywords: ["UPGRADE", "PRECISE", "POWERFUL", "COMFORTABLE"],
  },
  "thermage-flx": {
    englishName: "THERMAGE FLX",
    featureKeywords: ["LIFTING", "TIGHTENING", "CONTOURING", "COMFORT"],
  },
  "shurink-universe": {
    englishName: "SHRINK UNIVERSE",
    featureKeywords: ["EFFECTIVE", "COMFORT", "PRECISION", "LONG-LASTING"],
  },
  inmode: {
    englishName: "INMODE FORMA MINI",
    featureKeywords: ["TIGHTEN", "CONTOUR", "FAT-CARE", "HPV"],
  },
  ellanse: {
    englishName: "ELLANSÉ",
    featureKeywords: ["VOLUME", "COLLAGEN", "LONG-LASTING", "NATURAL"],
  },
  "clarity-ii": {
    englishName: "CLARITY II",
    featureKeywords: ["DUAL", "INTELLI", "MULTI", "SAFE"],
  },
  "fotona-starwalker": {
    englishName: "STARWALKER MAQX",
    featureKeywords: ["MULTI", "PRECISE", "UNIFORM", "PREMIUM"],
  },
  vbeam: {
    englishName: "VBEAM",
    featureKeywords: ["SELECT", "COOLING", "MULTI", "GENTLE"],
  },
  "secret-rf": {
    englishName: "SECRET RF",
    featureKeywords: ["PRECISE", "DEPTH", "BIPOLAR", "SYNERGY"],
  },
  "carpri-co2": {
    englishName: "CARPRI CO2",
    featureKeywords: ["FRACTIONAL", "DEPTH", "RENEW", "REFINE"],
  },
  "mirajet-forte": {
    englishName: "MIRAJET FORTE",
    featureKeywords: ["STERILE", "JET", "INSTANT", "GENTLE"],
  },
  "inmode-morpheus": {
    englishName: "INMODE MORPHEUS",
    featureKeywords: ["MICRONEEDLE", "RF", "FRACTIONAL", "RESURFACE"],
  },
  "markview-co2": {
    englishName: "CO2",
    featureKeywords: ["FRACTIONAL", "CO2", "PRECISE", "RENEW"],
  },
  markview: {
    englishName: "MARK-VU",
    featureKeywords: ["AI", "ANALYSIS", "MULTI-WAVE", "REPORT"],
  },
  "aqua-peel": {
    englishName: "AQUA PEEL",
    featureKeywords: ["HYDRO", "PEEL", "GENTLE", "GLOW"],
  },
  ldm: {
    englishName: "LDM SMART 1S",
    featureKeywords: ["ULTRASOUND", "DUAL-FREQ", "BARRIER", "CALM"],
  },
  bellalux: {
    englishName: "BELLALUX LED",
    featureKeywords: ["LED", "RED · BLUE", "PHOTOTHERAPY", "CALM"],
  },
  juvederm: {
    englishName: "JUVÉDERM VOLIFT",
    featureKeywords: ["HA FILLER", "VYCROSS", "NATURAL", "LASTING"],
  },
  belotero: {
    englishName: "BELOTERO",
    featureKeywords: ["HA FILLER", "CPM", "SOFT", "NATURAL"],
  },
  rejuran: {
    englishName: "REJURAN",
    featureKeywords: ["PN", "SKIN-BOOSTER", "REGEN", "TEXTURE"],
  },
  "rejuran-i": {
    englishName: "REJURAN i",
    featureKeywords: ["EYE", "PN", "FINE-LINES", "GENTLE"],
  },
  juvelook: {
    englishName: "JUVELOOK",
    featureKeywords: ["PDLLA", "COLLAGEN", "TEXTURE", "LASTING"],
  },
  "elravie-re20": {
    englishName: "ELRAVIE RE20",
    featureKeywords: ["HA", "BOOSTER", "HYDRATION", "GLOW"],
  },
  cellredm: {
    englishName: "CELLREDM",
    featureKeywords: ["COLLAGEN", "AMINO", "BOOSTER", "CALM"],
  },
  skinvive: {
    englishName: "SKINVIVE",
    featureKeywords: ["HA", "MICRODROP", "GLOW", "CHEEK"],
  },
  radiesse: {
    englishName: "RADIESSE",
    featureKeywords: ["CaHA", "COLLAGEN", "LIFT", "LASTING"],
  },
};

export function getDeviceMarketing(slug: string): DeviceMarketingMeta | null {
  return DEVICE_MARKETING[slug] ?? null;
}

const DEVICE_IMAGES: Record<string, string> = {
  "ulthera-prime": "/devices/ulthera-prime.png?v=4",
  "thermage-flx": "/devices/thermage-flx.png?v=3",
  "shurink-universe": "/devices/shurink-universe.png",
  inmode: "/devices/inmode.png",
  "clarity-ii": "/devices/clarity-ii.png",
  "fotona-starwalker": "/devices/fotona-starwalker.png",
  vbeam: "/devices/vbeam.png",
  "secret-rf": "/devices/secret-rf.png",
  "carpri-co2": "/devices/carpri-co2.png",
  "mirajet-forte": "/devices/mirajet-forte.png?v=3",
  "inmode-morpheus": "/devices/inmode-morpheus.png",
  "markview-co2": "/devices/markview-co2.png",
  markview: "/devices/markview.png",
  "aqua-peel": "/devices/aqua-peel.png?v=3",
  ldm: "/devices/ldm.png",
  bellalux: "/devices/bellalux.png",
  juvederm: "/devices/juvederm.png",
  belotero: "/devices/belotero.png",
  ellanse: "/devices/ellanse.jpg",
  rejuran: "/devices/rejuran.jpg",
  "rejuran-i": "/devices/rejuran-i.jpg",
  juvelook: "/devices/juvelook.jpg",
  "elravie-re20": "/devices/elravie-re20.jpg",
  cellredm: "/devices/cellredm.jpg",
  skinvive: "/devices/skinvive.jpg",
  radiesse: "/devices/radiesse.jpg",
};

export function getDeviceImage(slug: string): string | null {
  return DEVICE_IMAGES[slug] ?? null;
}

// 히어로(매거진 커버) 전용 울트라와이드 컷 — 없으면 기본 이미지 사용
const DEVICE_HERO_IMAGES: Record<string, string> = {
  "ulthera-prime": "/devices/ulthera-prime-hero.jpg",
  "thermage-flx": "/devices/thermage-flx-hero.jpg",
  "shurink-universe": "/devices/shurink-universe-hero.jpg",
  vbeam: "/devices/vbeam-hero.jpg?v=2",
  "secret-rf": "/devices/secret-rf-hero.jpg",
  inmode: "/devices/inmode-hero.jpg",
  "fotona-starwalker": "/devices/fotona-starwalker-hero.jpg",
  "inmode-morpheus": "/devices/inmode-morpheus-hero.jpg",
  ldm: "/devices/ldm-hero.jpg",
  markview: "/devices/markview-hero.jpg",
  "aqua-peel": "/devices/aqua-peel-hero.jpg",
  bellalux: "/devices/bellalux-hero.jpg",
  "carpri-co2": "/devices/carpri-co2-hero.jpg",
  "clarity-ii": "/devices/clarity-ii-hero.jpg",
  "markview-co2": "/devices/markview-co2-hero.jpg",
  "mirajet-forte": "/devices/mirajet-forte-hero.jpg",
  ellanse: "/devices/ellanse-hero.png",
  rejuran: "/devices/rejuran-hero.png?v=2",
  juvelook: "/devices/juvelook-hero.png?v=2",
  "elravie-re20": "/devices/elravie-re20-hero.png?v=3",
  cellredm: "/devices/cellredm-hero.png?v=2",
  skinvive: "/devices/skinvive-hero.png?v=3",
  radiesse: "/devices/radiesse-hero.png?v=3",
};

export function getDeviceHeroImage(slug: string): string | null {
  return DEVICE_HERO_IMAGES[slug] ?? getDeviceImage(slug);
}

// 모바일(세로 1080x1620) 히어로 — 없으면 데스크톱 히어로 사용
const DEVICE_HERO_MOBILE: Record<string, string> = {
  "ulthera-prime": "/devices/ulthera-prime-hero-m.jpg?v=2",
  "thermage-flx": "/devices/thermage-flx-hero-m.jpg?v=2",
  "shurink-universe": "/devices/shurink-universe-hero-m.jpg?v=2",
  vbeam: "/devices/vbeam-hero-m.jpg?v=2",
  "secret-rf": "/devices/secret-rf-hero-m.jpg",
  inmode: "/devices/inmode-hero-m.jpg?v=2",
  "clarity-ii": "/devices/clarity-ii-hero-m.jpg?v=2",
  "fotona-starwalker": "/devices/fotona-starwalker-hero-m.jpg",
  "inmode-morpheus": "/devices/inmode-morpheus-hero-m.jpg",
  ldm: "/devices/ldm-hero-m.jpg",
  markview: "/devices/markview-hero-m.jpg",
  "aqua-peel": "/devices/aqua-peel-hero-m.jpg",
  bellalux: "/devices/bellalux-hero-m.jpg",
  "carpri-co2": "/devices/carpri-co2-hero-m.jpg",
  "markview-co2": "/devices/markview-co2-hero-m.jpg",
  "mirajet-forte": "/devices/mirajet-forte-hero-m.jpg",
  ellanse: "/devices/ellanse-hero-m.jpg",
  rejuran: "/devices/rejuran-hero-m.jpg",
  juvelook: "/devices/juvelook-hero-m.jpg",
  "elravie-re20": "/devices/elravie-re20-hero-m.jpg",
  cellredm: "/devices/cellredm-hero-m.jpg",
  skinvive: "/devices/skinvive-hero-m.jpg",
  radiesse: "/devices/radiesse-hero-m.jpg",
};

export function getDeviceHeroMobileImage(slug: string): string | null {
  return DEVICE_HERO_MOBILE[slug] ?? getDeviceHeroImage(slug);
}



// 상세 페이지 INTRO 우측 이미지 — 데스크톱(1600x1000) / 모바일(1080x1350)
const DEVICE_DETAIL_IMAGES: Record<string, string> = {
  "aqua-peel": "/devices/aqua-peel-detail.jpg",
  bellalux: "/devices/bellalux-detail.jpg",
  "carpri-co2": "/devices/carpri-co2-detail.jpg",
  "clarity-ii": "/devices/clarity-ii-detail.jpg",
  "fotona-starwalker": "/devices/fotona-starwalker-detail.jpg",
  inmode: "/devices/inmode-detail.jpg",
  "inmode-morpheus": "/devices/inmode-morpheus-detail.jpg",
  ldm: "/devices/ldm-detail.jpg",
  markview: "/devices/markview-detail.jpg",
  "markview-co2": "/devices/markview-co2-detail.jpg",
  "mirajet-forte": "/devices/mirajet-forte-detail.jpg",
  "secret-rf": "/devices/secret-rf-detail.jpg",
  "shurink-universe": "/devices/shurink-universe-detail.jpg",
  "thermage-flx": "/devices/thermage-flx-detail.jpg",
  "ulthera-prime": "/devices/ulthera-prime-detail.jpg",
  vbeam: "/devices/vbeam-detail.jpg",
};

const DEVICE_DETAIL_MOBILE: Record<string, string> = {
  "aqua-peel": "/devices/aqua-peel-detail-m.jpg",
  bellalux: "/devices/bellalux-detail-m.jpg",
  "carpri-co2": "/devices/carpri-co2-detail-m.jpg",
  "clarity-ii": "/devices/clarity-ii-detail-m.jpg",
  "fotona-starwalker": "/devices/fotona-starwalker-detail-m.jpg",
  inmode: "/devices/inmode-detail-m.jpg",
  "inmode-morpheus": "/devices/inmode-morpheus-detail-m.jpg",
  ldm: "/devices/ldm-detail-m.jpg",
  markview: "/devices/markview-detail-m.jpg",
  "markview-co2": "/devices/markview-co2-detail-m.jpg",
  "mirajet-forte": "/devices/mirajet-forte-detail-m.jpg",
  "secret-rf": "/devices/secret-rf-detail-m.jpg",
  "shurink-universe": "/devices/shurink-universe-detail-m.jpg",
  "thermage-flx": "/devices/thermage-flx-detail-m.jpg",
  "ulthera-prime": "/devices/ulthera-prime-detail-m.jpg",
  vbeam: "/devices/vbeam-detail-m.jpg",
};

export function getDeviceDetailImage(slug: string): string | null {
  return DEVICE_DETAIL_IMAGES[slug] ?? null;
}

export function getDeviceDetailMobileImage(slug: string): string | null {
  return DEVICE_DETAIL_MOBILE[slug] ?? null;
}

const BY_LOCALE: Record<Locale, Record<string, DeviceDetail>> = {
  ko: koData as Record<string, DeviceDetail>,
  en: enData as Record<string, DeviceDetail>,
  ja: jaData as Record<string, DeviceDetail>,
  zh: zhData as Record<string, DeviceDetail>,
};

export function getDevice(locale: Locale, slug: string): DeviceDetail | null {
  return BY_LOCALE[locale]?.[slug] ?? null;
}

export function getAllDeviceParams(): Array<{ category: string; device: string }> {
  return Object.values(BY_LOCALE.ko).map((device) => ({
    category: device.category,
    device: device.slug,
  }));
}

const ORDER_BY_CATEGORY: Record<string, string[]> = {
  lifting: ["ulthera-prime", "thermage-flx", "shurink-universe", "inmode", "ellanse"],
  whitening: ["clarity-ii", "fotona-starwalker", "vbeam", "secret-rf"],
  acne: ["carpri-co2", "mirajet-forte", "aqua-peel", "secret-rf", "inmode-morpheus", "markview-co2", "ldm", "bellalux", "markview"],
  "anti-aging": ["rejuran", "rejuran-i", "juvelook", "elravie-re20", "cellredm", "skinvive", "radiesse", "juvederm", "belotero", "ellanse"],
};

export function getDevicesByCategory(
  locale: Locale,
  category: string
): DeviceDetail[] {
  const all = BY_LOCALE[locale];
  const order = ORDER_BY_CATEGORY[category] ?? [];
  if (!all) return [];
  return order.map((slug) => all[slug]).filter((item): item is DeviceDetail => !!item && item.category === category);
}
