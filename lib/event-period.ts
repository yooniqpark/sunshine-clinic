import type { EventStatus } from "./public-information";

const PERIODS: Record<string, { start: string; end: string }> = {
  "january-new-year-2027": { start: "2027-01-01", end: "2027-01-31" },
  "december-winter-2026": { start: "2026-12-01", end: "2026-12-31" },
  "november-2026": { start: "2026-11-01", end: "2026-11-30" },
  "september-2026": { start: "2026-09-01", end: "2026-09-30" },
  "grand-open-2026-07": { start: "2026-07-13", end: "2026-08-30" },
};

/** Compute once on the server, then pass this exact date to the client board. */
export function koreanCalendarDate(instant: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);
}

export function eventPeriodStatus(slug: string, asOfDate: string): { status: EventStatus; start?: string; end?: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOfDate)) throw new Error("Expected a Korean calendar date");
  if (slug === "first-visit-2026") return { status: "always" };
  if (slug === "december-hours-2026" || slug === "january-hours-2027") return { status: "notice" };
  const period = PERIODS[slug];
  if (!period) return { status: "inquire" }; // A publication date is not an expiry date.
  return { ...period, status: asOfDate < period.start ? "upcoming" : asOfDate > period.end ? "ended" : "ongoing" };
}
