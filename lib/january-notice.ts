type Locale = "ko" | "en" | "ja" | "zh";

const words = (ko: string, en: string, ja: string, zh: string) => ({ ko, en, ja, zh });
export const JANUARY_NOTICE_LOCALES: readonly Locale[] = ["ko", "en", "ja", "zh"];
const localeOf = (value: string): Locale => JANUARY_NOTICE_LOCALES.includes(value as Locale) ? value as Locale : "ko";

export const JANUARY_CLOSED_DAYS = [1, 3, 10, 17, 24, 31] as const;
export const JANUARY_WEEKDAY_HOURS = "10:00 – 20:00";
export const JANUARY_SATURDAY_HOURS = "10:00 – 16:00";

/** Announce the supplied January schedule before the new year; expire in Seoul time. */
export function isJanuaryNoticeActive(date = new Date()) {
  return date >= new Date("2026-12-28T00:00:00+09:00") && date < new Date("2027-02-01T00:00:00+09:00");
}

/** Sunday-first, complete weeks. UTC keeps the calendar independent of host timezone. */
export function getJanuaryCalendar(): (number | null)[] {
  const calendar: (number | null)[] = [
    ...Array.from({ length: new Date(Date.UTC(2027, 0, 1)).getUTCDay() }, () => null),
    ...Array.from({ length: 31 }, (_, index) => index + 1),
  ];
  return [...calendar, ...Array.from({ length: (7 - calendar.length % 7) % 7 }, () => null)];
}

export function januaryNoticeCopy(localeInput: string) {
  const locale = localeOf(localeInput);
  return {
    title: words("1월 진료안내", "January Clinic Schedule", "1月の診療案内", "1月门诊安排")[locale],
    subtitle: words(
      "일정 참고하시어 예약 및 내원에 불편 없으시길 바랍니다.",
      "Please check the schedule before booking or visiting.",
      "ご予約・ご来院の前に診療日をご確認ください。",
      "请提前确认门诊安排，以便预约及到院。",
    )[locale],
    closedSummary: words("1월 1일과 매주 일요일 휴진", "Closed January 1 and every Sunday", "1月1日・毎週日曜日は休診", "1月1日及每周日休诊")[locale],
    weekdays: words("평일", "Weekdays", "平日", "平日")[locale],
    saturday: words("토요일", "Saturday", "土曜日", "周六")[locale],
    closed: words("휴진", "Closed", "休診", "休诊")[locale],
    newYear: words("신정 휴진", "New Year · Closed", "元日休診", "元旦休诊")[locale],
    weekdaysShort: {
      ko: ["일", "월", "화", "수", "목", "금", "토"],
      en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      ja: ["日", "月", "火", "水", "木", "金", "土"],
      zh: ["日", "一", "二", "三", "四", "五", "六"],
    }[locale],
  };
}
