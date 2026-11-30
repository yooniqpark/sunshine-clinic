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
  "당신의 피부를 이해하는 곳, 선샤인의원\n대표원장 1:1 맞춤 진료를 통한 개인별 피부 관리.\n이벤트 기간: 12월 1일 ~ 12월 31일\n모든 이벤트 비용은 부가세 별도입니다.\n시술 가능 여부 및 세부 구성은 진료 후 결정됩니다.\n시술 효과 및 회복 기간은 개인에 따라 차이가 있을 수 있습니다.\n예약 및 문의: 선샤인의원 카카오톡 채널\nSUNSHINE SKIN CLINIC",
  "Sunshine Clinic, where your skin is understood.\nPersonalized skin care through a one-to-one consultation with the head physician.\nEvent period: December 1–31\nVAT is not included in any event price.\nTreatment suitability and the detailed program are determined after consultation.\nResults and recovery time may vary by individual.\nReservations and inquiries: Sunshine Clinic KakaoTalk channel\nSUNSHINE SKIN CLINIC",
  "あなたの肌を理解する場所、サンシャイン医院。\n代表院長との1対1の診療による、一人ひとりに合わせたスキンケア。\nイベント期間：12月1日～12月31日\nすべてのイベント料金はVAT別途です。\n施術の適応や詳しい内容は診療後に決定します。\n施術効果や回復期間には個人差があります。\nご予約・お問い合わせ：サンシャイン医院のカカオトークチャンネル\nSUNSHINE SKIN CLINIC",
  "理解您肌肤的地方，Sunshine诊所。\n由院长提供一对一诊疗，制定个性化肌肤护理。\n活动期间：12月1日至12月31日\n所有活动价格均不含增值税。\n是否适合治疗及具体方案将在诊疗后决定。\n治疗效果及恢复时间可能因人而异。\n预约及咨询：Sunshine诊所KakaoTalk频道\nSUNSHINE SKIN CLINIC",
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
  {
    slug: "bright-clear",
    name: words("브라이트 & 클리어", "Bright & Clear", "美白・透明感ケア", "焕亮净肤"),
    kicker: "04 / BRIGHT & CLEAR",
    copy: words("맑고 균일한 피부톤을 위한 겨울철 집중 관리", "Focused winter care for a clear, even-looking skin tone", "明るく均一な肌色を目指す冬の集中ケア", "为清透均匀肤色打造冬季集中护理"),
    rows: [
      {
        name: words("홍조 집중 패키지", "Redness Care Package", "赤ら顔集中ケア", "泛红集中护理套餐"),
        desc: words("브이빔 + GA 필링 + LDM 수분 관리 · 5회", "Vbeam + GA peel + LDM hydration care · 5 sessions", "Vビーム＋GAピーリング＋LDM保湿ケア・5回", "Vbeam＋GA焕肤＋LDM补水护理 · 5次"), event: "80만원",
      },
      {
        name: words("색소 집중 패키지", "Pigmentation Care Package", "色素集中ケア", "色素集中护理套餐"),
        desc: words("토닝 레이저 + 미백 필링 + LDM 수분 관리 · 5회", "Toning laser + brightening peel + LDM hydration care · 5 sessions", "トーニングレーザー＋美白ピーリング＋LDM保湿ケア・5回", "调色激光＋焕亮焕肤＋LDM补水护理 · 5次"), event: "60만원",
      },
      {
        name: words("트리플 레이저 패키지", "Triple Laser Package", "トリプルレーザーパッケージ", "三重激光套餐"),
        desc: words("브이빔 + 토닝레이저 2가지 + GA 필링 + 이온자임 / LDM 관리 · 10회", "Vbeam + two toning laser modalities + GA peel + Ionzyme / LDM care · 10 sessions", "Vビーム＋2種類のトーニングレーザー＋GAピーリング＋イオンザイム／LDMケア・10回", "Vbeam＋两种调色激光＋GA焕肤＋Ionzyme／LDM护理 · 10次"), event: "150만원",
      },
    ],
  },
  {
    slug: "winter-hair-removal",
    name: words("윈터 제모", "Winter Hair Removal", "冬の脱毛", "冬季脱毛"),
    kicker: "05 / WINTER HAIR REMOVAL",
    copy: words(
      "다가올 여름을 위한 준비, 지금부터. 노출이 적은 겨울부터 시작하는 레이저 제모. 반복되는 면도의 번거로움을 줄이고, 모발의 성장 주기에 맞춰 매끄러운 피부를 준비하세요. 클라리티 레이저 제모 1년 무제한 프로그램.",
      "Prepare for the coming summer, starting now. Begin laser hair removal in winter, when skin is less exposed. Reduce repeated shaving and plan care around the hair growth cycle. Clarity laser hair removal: a one-year unlimited program.",
      "次の夏への準備を、今から。肌の露出が少ない冬に始めるレーザー脱毛。繰り返すシェービングの手間を減らし、毛の成長周期に合わせて肌を整えましょう。クラリティレーザー脱毛・1年間回数無制限プログラム。",
      "从现在开始，为下一个夏天做好准备。在肌肤暴露较少的冬季开启激光脱毛，减少反复剃毛的麻烦，配合毛发生长周期进行护理。Clarity激光脱毛一年不限次数方案。",
    ),
    rows: [
      { name: words("얼굴 전체", "Full face", "顔全体", "全脸"), desc: words("1년 무제한", "Unlimited for one year", "1年間回数無制限", "一年不限次数"), event: "40만원" },
      { name: words("인중", "Upper lip", "鼻下", "上唇"), desc: words("1년 무제한", "Unlimited for one year", "1年間回数無制限", "一年不限次数"), event: "15만원" },
      { name: words("인중 + 앞턱", "Upper lip + front chin", "鼻下＋あご前面", "上唇＋下巴前部"), desc: words("1년 무제한", "Unlimited for one year", "1年間回数無制限", "一年不限次数"), event: "20만원" },
      { name: words("겨드랑이", "Underarms", "ワキ", "腋下"), desc: words("1년 무제한", "Unlimited for one year", "1年間回数無制限", "一年不限次数"), event: "20만원" },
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
    title: title[locale], subtitle: subtitle[locale], period: "2026.12.01 – 12.31",
    vatNote: words("부가세(VAT) 별도", "VAT not included", "VAT別途", "不含增值税")[locale], pillLabel: "DEC WINTER", closingCopy: closing[locale],
    categories: sections.map(section => ({
      slug: section.slug, name: section.name[locale], kicker: section.kicker, copy: section.copy[locale],
      rows: section.rows.map(row => ({
        name: row.name[locale], desc: "desc" in row ? (typeof row.desc === "string" ? row.desc : row.desc?.[locale]) : undefined,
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
