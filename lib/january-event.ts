import type { PopupEvent, PopupTheme } from "./event-popup";

export const JANUARY_EVENT_SLUG = "january-new-year-2027";
export const JANUARY_MANAGED_SLUG = "managed-january-new-year-2027";
export const JANUARY_EVENT_POSTER = "/events/new-year-sunrise-2027-v2.webp";
// The owner supplied a 472×662 screenshot. Preserve its native frame; overlay text is HTML.
export const JANUARY_EVENT_POSTER_SIZE = { width: 472, height: 662 } as const;
// Publication may precede the offer period. The visible terms remain January 1–31.
export const JANUARY_ANNOUNCE_AT = "2026-12-27T15:00:00.000Z";
export const JANUARY_EXPIRES_AT = "2027-01-31T14:59:59.999Z";
export const JANUARY_EVENT_LOCALES = ["ko", "en", "ja", "zh"] as const;
type Locale = typeof JANUARY_EVENT_LOCALES[number];
const words = (ko: string, en: string, ja: string, zh: string) => ({ ko, en, ja, zh });
const localeOf = (value: string): Locale => JANUARY_EVENT_LOCALES.includes(value as Locale) ? value as Locale : "ko";

const title = words("2027 새해맞이 특별 이벤트", "2027 New Year Special", "2027 新年特別イベント", "2027 迎新年特别优惠");
const subtitle = words("원했던 시술, 기다렸던 가격.", "The treatments you wanted. The prices you waited for.", "気になっていた施術を、待ち望んだ価格で。", "心仪的项目，期待的价格。");
const coverTitle = {
  ko: ["새해맞이", "특별 이벤트"], en: ["New Year", "Special Offers"],
  ja: ["新年", "特別イベント"], zh: ["迎新年", "特别优惠"],
};
const sections = [
  {
    slug: "lifting", kicker: "01 / LIFTING",
    name: words("리프팅", "Lifting", "リフティング", "提拉"),
    copy: words("탄력부터 피부결까지, 한 번에!", "Firmness and skin texture, together.", "ハリから肌のキメまで、一度に。", "从弹性到肤质，一同护理。"),
    rows: [
      {
        name: words("울쎄라피 프라임 300샷", "Ultherapy Prime 300 shots", "ウルセラプライム300ショット", "Ultherapy Prime 300发"),
        desc: words("커스텀 스킨보톡스 + 리쥬란 HB 2cc", "Custom skin botox + Rejuran HB 2cc", "カスタムスキンボトックス + リジュランHB 2cc", "定制水光肉毒 + 丽珠兰HB 2cc"),
        original: "155만원", event: "100만원",
      },
      {
        name: words("울쎄라피 프라임 400샷", "Ultherapy Prime 400 shots", "ウルセラプライム400ショット", "Ultherapy Prime 400发"),
        desc: words("커스텀 스킨보톡스 + 리쥬란 HB 2cc", "Custom skin botox + Rejuran HB 2cc", "カスタムスキンボトックス + リジュランHB 2cc", "定制水光肉毒 + 丽珠兰HB 2cc"),
        original: "195만원", event: "140만원",
      },
      {
        name: words("울쎄라 600샷", "Ulthera 600 shots", "ウルセラ600ショット", "Ulthera 600发"),
        desc: words("커스텀 스킨보톡스 + 리쥬란 HB 2cc", "Custom skin botox + Rejuran HB 2cc", "カスタムスキンボトックス + リジュランHB 2cc", "定制水光肉毒 + 丽珠兰HB 2cc"),
        original: "255만원", event: "200만원",
      },
      {
        name: words("슈링크 600샷 + 리쥬란 HB 2cc", "Shurink 600 shots + Rejuran HB 2cc", "シュリンク600ショット + リジュランHB 2cc", "Shurink 600发 + 丽珠兰HB 2cc"),
        original: "94만원", event: "35만원",
      },
    ],
  },
  {
    slug: "premium-filler", kicker: "02 / PREMIUM FILLER",
    name: words("수입 필러", "Premium Filler", "輸入フィラー", "进口填充"),
    copy: words("자연스러운 볼륨, 섬세하게 완성하는 아름다운 균형.", "Natural-looking volume and carefully balanced contours.", "自然なボリュームで、繊細に整える美しいバランス。", "自然丰盈，细致塑造美丽平衡。"),
    rows: [{
      name: words("프리미엄 수입 필러 쥬비덤 · 벨로테로", "Premium filler · Juvederm / Belotero", "プレミアム輸入フィラー ジュビダーム・ベロテロ", "高端进口填充 乔雅登 · 保柔缇"),
      desc: words("1cc 기준", "Per 1cc", "1ccあたり", "每1cc"), original: "40만원", event: "29만원",
    }],
  },
  {
    slug: "radiesse", kicker: "03 / RADIESSE",
    name: words("레디어스 볼륨", "Radiesse Volume", "レディエッセ ボリューム", "Radiesse 丰盈护理"),
    copy: words("볼륨과 탄력을 함께 생각하다.", "Considering volume and firmness together.", "ボリュームとハリを一緒に考える。", "兼顾丰盈与弹性。"),
    rows: [{ name: words("레디어스 1병", "Radiesse 1 vial", "レディエッセ1本", "Radiesse 1瓶"), original: "80만원", event: "49만원" }],
  },
  {
    slug: "gold-ptt", kicker: "04 / GOLD PTT",
    name: words("여드름 집중 케어", "Focused Acne Care", "ニキビ集中ケア", "痘痘集中护理"),
    copy: words("반복되는 여드름, 이제는 집중 관리.", "Focused care for recurring acne.", "繰り返すニキビに、集中ケア。", "针对反复痘痘，集中护理。"),
    rows: [{
      name: words("골드 PTT + LDM 진정관리", "Gold PTT + LDM soothing care", "ゴールドPTT + LDM鎮静ケア", "黄金PTT + LDM舒缓护理"),
      desc: words("3회", "3 sessions", "3回", "3次"), original: "90만원", event: "49만원",
    }],
  },
  {
    slug: "hydra-care", kicker: "05 / HYDRA CARE",
    name: words("수분 집중 케어", "Hydration Care", "保湿集中ケア", "集中补水护理"),
    copy: words("깨끗한 피부결, 촉촉한 수분을 더하다.", "Refined skin texture with added hydration.", "すっきりした肌のキメに、うるおいを。", "细腻肤质，补充水润。"),
    rows: [{
      name: words("아쿠아필 + LDM 수분관리", "Aqua peel + LDM hydration care", "アクアピール + LDM保湿ケア", "Aqua清洁焕肤 + LDM补水护理"),
      desc: words("5회", "5 sessions", "5回", "5次"), original: "115만원", event: "45만원",
    }],
  },
  {
    slug: "iv-therapy", kicker: "06 / IV THERAPY",
    name: words("수액 테라피", "IV Therapy", "点滴ケア", "静脉输液护理"),
    copy: words("새해, 지친 일상 속 나를 위한 작은 휴식.", "A small pause for yourself in the new year.", "新年、忙しい毎日に自分のためのひと休み。", "新的一年，在忙碌日常中给自己片刻休息。"),
    rows: [{
      name: words("백옥주사", "Baekok injection", "白玉注射", "白玉注射"),
      desc: words("1회", "1 session", "1回", "1次"), original: "5만원", event: "3만원",
    }],
  },
  {
    slug: "redness-care", kicker: "07 / REDNESS CARE",
    name: words("홍조 집중 패키지", "Redness Care Package", "赤ら顔集中ケア", "泛红集中护理套餐"),
    copy: words("붉고 예민한 피부를 위한 섬세한 솔루션.", "Carefully tailored care for red, sensitive skin.", "赤みのある敏感な肌のための繊細なケア。", "为泛红敏感肌提供细致护理。"),
    rows: [{
      name: words("브이빔 + GA필링 + LDM 수분관리", "Vbeam + GA peel + LDM hydration care", "Vビーム + GAピーリング + LDM保湿ケア", "Vbeam + GA焕肤 + LDM补水护理"),
      desc: words("5회", "5 sessions", "5回", "5次"), event: "80만원",
    }],
  },
  {
    slug: "pigment-care", kicker: "08 / PIGMENT CARE",
    name: words("색소 집중 패키지", "Pigmentation Care Package", "色素集中ケア", "色素集中护理套餐"),
    copy: words("칙칙함은 덜고, 맑고 균일한 피부톤을 위해.", "Care for a clearer, more even-looking skin tone.", "くすみをケアし、明るく均一な肌色へ。", "护理暗沉，打造清透均匀肤色。"),
    rows: [{
      name: words("스타워커 및 클라리티 II + 미백필링 + LDM 수분관리", "StarWalker and Clarity II + brightening peel + LDM hydration care", "スターウォーカーおよびクラリティII + 美白ピーリング + LDM保湿ケア", "StarWalker及Clarity II + 提亮焕肤 + LDM补水护理"),
      desc: words("5회", "5 sessions", "5回", "5次"), event: "60만원",
    }],
  },
];

const accent = "#4b6b57", ink = "#382f26", background = "#f5e5bc", panel = "#fcf8ef";
const theme: PopupTheme = {
  tab: accent, tabText: "#ffffff", panel, line: `${accent}33`, accent, ink,
  sub: `${ink}bb`, meta: `${ink}99`, pill: accent, pillText: "#ffffff",
  tableBg: "#fffdf8", tableLine: `${accent}24`, headBg: `${accent}14`, headText: ink,
  price: accent, unit: `${ink}99`, noteBg: `${accent}12`, noteText: `${ink}bb`,
  catBg: "#ede8da", catText: `${ink}cc`, catOnBg: accent, catOnText: "#ffffff",
  footBg: ink, footText: "#ffffffbb", footStrong: "#ffffff",
};

export function getJanuaryEvent(localeInput: string): PopupEvent {
  const locale = localeOf(localeInput);
  return {
    id: JANUARY_MANAGED_SLUG, tabLabel: "JAN NEW YEAR", tabShort: "NEW YEAR",
    poster: JANUARY_EVENT_POSTER,
    posterAlt: words("황금빛 해돋이와 바다를 담은 2027 새해 이벤트", "2027 New Year event with a golden sunrise over the sea", "黄金色の日の出と海を描いた2027新年イベント", "金色海上日出的2027新年活动")[locale],
    posterFit: "cover", posterBg: background, ctaFill: `${panel}ee`, ctaBorder: `${accent}66`,
    ctaLabel: words("1월 혜택 · 가격 보기", "View January offers", "1月の特別価格を見る", "查看一月优惠")[locale],
    posterOverlay: { placement: "top", tone: "ink", kicker: "SUNSHINE SKIN CLINIC", titleLines: coverTitle[locale], sub: subtitle[locale] },
    eyebrow: "SUNSHINE NEW YEAR · 2027", title: title[locale], subtitle: subtitle[locale],
    period: "2027.01.01 – 01.31",
    vatNote: words("부가세(VAT) 별도", "VAT not included", "VAT別途", "不含增值税")[locale],
    pillLabel: "JAN NEW YEAR", closingCopy: "",
    categories: sections.map(section => ({
      slug: section.slug, kicker: section.kicker, name: section.name[locale], copy: section.copy[locale],
      rows: section.rows.map(row => ({
        name: row.name[locale], desc: "desc" in row ? row.desc?.[locale] : undefined,
        original: "original" in row ? row.original : undefined, event: row.event,
      })),
    })), theme,
  };
}

export function getJanuaryEventDraft() {
  const event = getJanuaryEvent("ko");
  const localized = (pick: (value: PopupEvent) => string) =>
    Object.fromEntries(JANUARY_EVENT_LOCALES.map(locale => [locale, pick(getJanuaryEvent(locale))]));
  const template = {
    version: 1, template: "price-list",
    tabLabel: localized(value => value.tabLabel), ctaLabel: localized(value => value.ctaLabel),
    vatNote: localized(value => value.vatNote), closingCopy: localized(value => value.closingCopy),
    posterFit: event.posterFit,
    theme: { accent: theme.accent, background, panel, text: ink },
    sections: event.categories.map((section, si) => ({
      id: section.slug, layout: "list",
      menuLabel: localized(value => value.categories[si].name),
      kicker: localized(value => value.categories[si].kicker),
      title: localized(value => value.categories[si].name),
      description: localized(value => value.categories[si].copy), columns: [],
      rows: section.rows.map((row, ri) => ({
        id: `${section.slug}-${ri + 1}`, name: localized(value => value.categories[si].rows[ri].name),
        description: localized(value => value.categories[si].rows[ri].desc ?? ""),
        originalPrice: row.original ?? "", eventPrice: row.event, prices: [],
      })),
    })),
  };
  return {
    slug: JANUARY_MANAGED_SLUG, tag: event.eyebrow, title: event.title, period: event.period,
    desc: event.subtitle, body: "", bgColor: background, photoUrl: event.poster, bannerFocus: "center",
    published: false, sortIndex: -3, templateData: JSON.stringify(template),
    translations: JANUARY_EVENT_LOCALES.filter(locale => locale !== "ko").map(locale => {
      const translation = getJanuaryEvent(locale);
      return { locale, title: translation.title, desc: translation.subtitle, body: "" };
    }),
  };
}

export function getJanuaryEventSeed() {
  return { ...getJanuaryEventDraft(), published: true, startsAt: JANUARY_ANNOUNCE_AT, endsAt: JANUARY_EXPIRES_AT };
}
