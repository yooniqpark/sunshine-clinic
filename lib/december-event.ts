import type { PopupEvent, PopupTheme } from "./event-popup";

type Locale = "ko" | "en" | "ja" | "zh";
const locales: Locale[] = ["ko", "en", "ja", "zh"];
const words = (ko: string, en: string, ja: string, zh: string) => ({ ko, en, ja, zh });

export const DECEMBER_LIFTING_LABEL = words("LIFTING EVENT", "Lifting Event", "リフティングイベント", "提拉活动");

const title = words("12월 WINTER SPECIAL", "December WINTER SPECIAL", "12月 WINTER SPECIAL", "12月 WINTER SPECIAL");
const subtitle = words(
  "한 해의 마무리, 나를 위한 특별한 피부 관리",
  "A special moment of skin care to close the year",
  "一年の締めくくりに、自分のための特別なスキンケア",
  "岁末时光，给自己一份特别的肌肤呵护",
);
const closing = words(
  "더욱 아름답고 자신 있는 연말을 위한 선샤인의원 12월 특별 혜택.",
  "Sunshine Clinic's December special offers for the year-end season.",
  "年末に向けたサンシャイン医院の12月特別メニュー。",
  "Sunshine诊所十二月年末特别优惠。",
);

const sections = [
  {
    slug: "premium-lifting",
    name: words("프리미엄 리프팅", "Premium Lifting", "プレミアムリフティング", "高端提拉"),
    kicker: "01 / PREMIUM LIFTING",
    copy: words("탄탄한 피부, 섬세하게 완성하는 페이스라인", "Firm skin, a carefully refined facial contour", "ハリのある肌、丁寧に整えるフェイスライン", "紧致肌肤，细致勾勒面部轮廓"),
    rows: [
      { name: words("울쎄라 300샷 + 수면마취", "Ulthera 300 shots + sedation", "ウルセラ300ショット + 鎮静麻酔", "超声刀300发 + 镇静麻醉"), event: "100만원" },
      { name: words("울쎄라 400샷 + 수면마취", "Ulthera 400 shots + sedation", "ウルセラ400ショット + 鎮静麻酔", "超声刀400发 + 镇静麻醉"), event: "140만원" },
      { name: words("써마지 600샷 + 수면마취", "Thermage 600 shots + sedation", "サーマジ600ショット + 鎮静麻酔", "热玛吉600发 + 镇静麻醉"), event: "190만원" },
      { name: words("써마지 900샷 + 수면마취", "Thermage 900 shots + sedation", "サーマジ900ショット + 鎮静麻酔", "热玛吉900发 + 镇静麻醉"), event: "290만원" },
      { name: words("울쎄라 400샷 + 써마지 600샷 + 수면마취", "Ulthera 400 shots + Thermage 600 shots + sedation", "ウルセラ400ショット + サーマジ600ショット + 鎮静麻酔", "超声刀400发 + 热玛吉600发 + 镇静麻醉"), event: "300만원" },
      { name: words("슈링크 600샷 + 턱라인 스킨보톡스", "Shurink 600 shots + jawline skin botox", "シュリンク600ショット + フェイスラインスキンボトックス", "Shurink 600发 + 下颌线水光肉毒"), event: "25만원" },
    ],
  },
  {
    slug: "steady-seller",
    name: words("스테디셀러", "Steady Seller", "定番人気メニュー", "人气经典"),
    kicker: "02 / STEADY SELLER",
    copy: words("겨울철 속건조부터 피부결, 탄력까지", "Winter hydration, skin texture and firmness", "冬のインナードライから肌質、ハリまで", "从冬季内干到肤质与弹性"),
    rows: [
      { name: words("셀르디엠 1병 + 스킨보톡스", "Cellredm 1 vial + skin botox", "セルディエム1本 + スキンボトックス", "Cellredm 1瓶 + 水光肉毒"), original: "80만원", event: "49만원" },
      { name: words("엘라비에 리투오 1병 + 스킨보톡스", "Elravie Re2O 1 vial + skin botox", "エラビエ リトゥオ1本 + スキンボトックス", "Elravie Re2O 1瓶 + 水光肉毒"), original: "90만원", event: "59만원" },
      { name: words("리쥬란HB 2CC + 더마샤인으로 진행", "Rejuran HB 2cc with Derma Shine", "リジュランHB 2cc・ダーマシャイン使用", "丽珠兰HB 2cc · 使用Derma Shine"), original: "45만원", event: "19만원" },
    ],
  },
  {
    slug: "filler-encore",
    name: words("필러 앵콜", "Filler Encore", "フィラー アンコール", "填充返场"),
    kicker: "03 / FILLER ENCORE",
    copy: words("뉴라미스 필러 부위별 맞춤 디자인", "Neuramis filler, tailored to each area", "ニューラミスフィラー、部位別のデザイン", "Neuramis填充 · 分部位定制设计"),
    rows: [
      { name: words("눈밑 필러", "Under-eye filler", "目の下フィラー", "眼下填充"), desc: "1cc", original: "30만원", event: "15만원" },
      { name: words("앞광대 필러", "Front-cheek filler", "頬前面フィラー", "前颧部填充"), desc: "1cc", original: "30만원", event: "15만원" },
      { name: words("팔자 필러", "Nasolabial fold filler", "ほうれい線フィラー", "法令纹填充"), desc: "1cc", original: "30만원", event: "15만원" },
      { name: words("입술 필러", "Lip filler", "リップフィラー", "唇部填充"), desc: "1cc", original: "30만원", event: "15만원" },
    ],
  },
];

// Match the existing managed-event theme mapping in the actual popup.
const accent = "#a63f36", ink = "#23344b", background = "#e5edf6", panel = "#faf7f1";
const theme: PopupTheme = {
  tab: accent, tabText: "#ffffff", panel,
  line: `${accent}33`, accent, ink,
  sub: `${ink}bb`, meta: `${ink}88`, pill: accent, pillText: "#ffffff",
  tableBg: "#ffffffcc", tableLine: `${accent}24`, headBg: `${accent}14`,
  headText: ink, price: accent, unit: `${ink}88`,
  noteBg: `${accent}12`, noteText: `${ink}bb`, catBg: background,
  catText: `${ink}aa`, catOnBg: accent, catOnText: "#ffffff",
  footBg: ink, footText: "#ffffffbb", footStrong: "#ffffff",
};

export function getDecemberEvent(localeInput: string): PopupEvent {
  const locale = locales.includes(localeInput as Locale) ? localeInput as Locale : "ko";
  return {
    id: "managed-december-winter-2026",
    tabLabel: "DEC WINTER", tabShort: "DEC WINTER",
    poster: "/events/winter-blue-hat-white-scarf-v2.webp",
    posterAlt: words("눈송이가 내려앉은 파란 니트 모자와 흰 목도리를 착용한 모델", "Winter portrait of a model wearing a snow-dusted blue knit hat and white scarf", "雪が舞い降りた青いニット帽と白いマフラーを着用したモデル", "戴着落雪蓝色针织帽、围着白色围巾的模特冬日肖像")[locale],
    posterFit: "cover", posterBg: background, ctaFill: `${panel}ee`, ctaBorder: "transparent",
    ctaLabel: words("12월 혜택 · 가격 보기", "View December offers", "12月の特別価格を見る", "查看十二月优惠")[locale],
    posterOverlay: { kicker: "SUNSHINE DECEMBER · WINTER SPECIAL", titleLines: ["WINTER", "SPECIAL"], label: DECEMBER_LIFTING_LABEL[locale], sub: "" },
    eyebrow: "SUNSHINE DECEMBER · WINTER SPECIAL",
    title: title[locale], subtitle: subtitle[locale], period: "2026.12",
    // The supplied sheet does not specify VAT; leave this unconfirmed rather than invent a term.
    vatNote: "", pillLabel: "DEC WINTER", closingCopy: closing[locale],
    categories: sections.map(section => ({
      slug: section.slug, name: section.name[locale], kicker: section.kicker, copy: section.copy[locale],
      rows: section.rows.map(row => ({
        name: row.name[locale], desc: "desc" in row ? row.desc : undefined,
        original: "original" in row ? row.original : undefined, event: row.event,
      })),
    })),
    theme,
  };
}

export function getDecemberEventDraft() {
  const event = getDecemberEvent("ko");
  const localized = (pick: (value: PopupEvent) => string) =>
    Object.fromEntries(locales.map(locale => [locale, pick(getDecemberEvent(locale))]));
  const template = {
    version: 1, template: "price-list",
    tabLabel: localized(value => value.tabLabel), ctaLabel: localized(value => value.ctaLabel),
    vatNote: localized(value => value.vatNote), closingCopy: localized(value => value.closingCopy),
    posterFit: event.posterFit,
    theme: { accent: theme.accent, background: event.posterBg, panel: theme.panel, text: theme.ink },
    sections: event.categories.map((section, si) => ({
      id: section.slug, layout: "list",
      menuLabel: localized(value => value.categories[si].name),
      kicker: localized(value => value.categories[si].kicker),
      title: localized(value => value.categories[si].name),
      description: localized(value => value.categories[si].copy), columns: [],
      rows: section.rows.map((row, ri) => ({
        id: `${section.slug}-${ri + 1}`,
        name: localized(value => value.categories[si].rows[ri].name),
        description: localized(value => value.categories[si].rows[ri].desc ?? ""),
        originalPrice: row.original ?? "", eventPrice: row.event, prices: [],
      })),
    })),
  };
  return {
    slug: event.id, tag: event.eyebrow, title: event.title, period: event.period,
    desc: event.subtitle, body: event.closingCopy, bgColor: event.posterBg ?? theme.panel,
    photoUrl: event.poster, bannerFocus: "center",
    published: false, sortIndex: -1,
    templateData: JSON.stringify(template),
    translations: { create: locales.filter(locale => locale !== "ko").map(locale => {
      const translation = getDecemberEvent(locale);
      return { locale, title: translation.title, desc: translation.subtitle, body: translation.closingCopy };
    }) },
  };
}
