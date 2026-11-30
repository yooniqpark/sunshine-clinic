import type { PopupEvent } from "./event-popup";

type Locale = "ko" | "en" | "ja" | "zh";
const localized = (ko: string, en: string, ja: string, zh: string) => ({ ko, en, ja, zh });
export const WINTER_NOTICE_LOCALES: Locale[] = ["ko", "en", "ja", "zh"];
const localeOf = (locale: string): Locale => WINTER_NOTICE_LOCALES.includes(locale as Locale) ? locale as Locale : "ko";
export const EXAM_WINTER_POSTER = "/events/exam-celebration-sharp-2026-v2.webp";
export const EXAM_POSTER_QUALITY = 95;
export const EXAM_WINTER_EXCLUSIONS = "보톡스 · 염증주사 · 점 제거 · 보험진료 등은 할인 대상에서 제외됩니다.";

const exam = {
  title: localized("선샤인 수능 Event", "Sunshine Exam Event", "サンシャイン 受験生イベント", "Sunshine 考生优惠"),
  subtitle: localized("수능생 및 수능생 가족 모두 포함 · 수험표 지참", "For exam students and their families · Bring your exam admission ticket", "受験生ご本人・ご家族対象 · 受験票をご持参ください", "考生及家属均可参加 · 请携带准考证"),
  exclusions: localized(EXAM_WINTER_EXCLUSIONS, "Botox, anti-inflammatory injections, mole removal and insurance-covered care are excluded.", "ボトックス・炎症注射・ほくろ除去・保険診療などは割引対象外です。", "肉毒、消炎针、点痣及医保诊疗等不参与折扣。"),
  category: localized("수험생 할인", "Exam Student Discount", "受験生割引", "考生折扣"),
  lifting: localized("리프팅", "Lifting", "リフティング", "提拉"),
  skin: localized("색소 · 여드름 · 흉터 · 모공 · 홍조 등", "Pigmentation · Acne · Scars · Pores · Redness", "色素 · ニキビ · 傷跡 · 毛穴 · 赤ら顔など", "色素 · 痘痘 · 疤痕 · 毛孔 · 泛红等"),
};

export function getExamWinterCover(localeInput: string): Pick<PopupEvent, "poster" | "posterFit" | "posterBg" | "posterOverlay"> {
  const locale = localeOf(localeInput);
  return {
    poster: EXAM_WINTER_POSTER, posterFit: "cover", posterBg: "#f8f8f6",
    posterOverlay: {
      placement: "top", tone: "ink",
      kicker: "EXAM SEASON SPECIAL",
      titleLines: locale === "ko" ? ["수고한 너를 위한", "선샤인 수능 Event"] : ["SUNSHINE", exam.title[locale]],
      sub: exam.subtitle[locale],
    },
  };
}

export function getExamWinterContent(localeInput: string) {
  const locale = localeOf(localeInput);
  return {
    ...getExamWinterCover(locale),
    title: exam.title[locale], posterAlt: exam.title[locale],
    subtitle: exam.subtitle[locale], closingCopy: exam.exclusions[locale],
    categories: [{
      slug: "exam-discount", name: exam.category[locale], kicker: "EXAM SEASON SPECIAL",
      copy: exam.subtitle[locale], rows: [
        { name: exam.lifting[locale], event: "10%" },
        { name: exam.skin[locale], event: "20%" },
      ],
    }],
  };
}

export const DECEMBER_CLOSED_DAYS = [6, 13, 20, 25, 27] as const;
export const DECEMBER_WEEKDAY_HOURS = "10:00 – 20:00";
export const DECEMBER_SATURDAY_HOURS = "10:00 – 16:00";
export function isDecemberNoticeActive(date = new Date()) {
  return date >= new Date("2026-11-30T00:00:00+09:00") && date < new Date("2027-01-01T00:00:00+09:00");
}
export function getDecemberCalendar() {
  // Sunday-first calendar. UTC prevents the execution host timezone shifting days.
  return [
    ...Array.from({ length: new Date(Date.UTC(2026, 11, 1)).getUTCDay() }, () => null),
    ...Array.from({ length: 31 }, (_, index) => index + 1),
  ];
}
export function decemberNoticeCopy(localeInput: string) {
  const locale = localeOf(localeInput);
  return {
    title: localized("12월 진료 안내", "December Clinic Schedule", "12月の診療案内", "12月门诊安排")[locale],
    closedSummary: localized("매주 일요일, 12월 25일(금) 휴진", "Closed every Sunday and Friday, December 25", "毎週日曜日・12月25日（金）は休診", "每周日及12月25日（周五）休诊")[locale],
    weekdays: localized("평일", "Weekdays", "平日", "平日")[locale],
    saturday: localized("토요일", "Saturday", "土曜日", "周六")[locale],
    closed: localized("휴진", "Closed", "休診", "休诊")[locale],
    christmas: localized("크리스마스 휴진", "Christmas · Closed", "クリスマス休診", "圣诞节休诊")[locale],
    weekdaysShort: {
      ko: ["일", "월", "화", "수", "목", "금", "토"],
      en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      ja: ["日", "月", "火", "水", "木", "金", "土"],
      zh: ["日", "一", "二", "三", "四", "五", "六"],
    }[locale],
  };
}
