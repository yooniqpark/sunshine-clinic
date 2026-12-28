"use client";

import { useLocale } from "next-intl";
import Image from "next/image";
import {
  JANUARY_CLOSED_DAYS, JANUARY_SATURDAY_HOURS, JANUARY_WEEKDAY_HOURS,
  getJanuaryCalendar, januaryNoticeCopy,
} from "@/lib/january-notice";

export const JANUARY_NOTICE_PALETTE = {
  paper: "#faf8f2", ink: "#293e34", muted: "#59685c",
  accent: "#48634f", rule: "#d5dcd1", title: "#6f856e",
  closed: "#b4510c", closedFill: "#ba5208", closedText: "#ffffff",
  tab: "#e7eadf",
};

export function JanuaryHoursDetail() {
  const copy = januaryNoticeCopy(useLocale());
  const color = JANUARY_NOTICE_PALETTE;
  const calendar = getJanuaryCalendar();
  const weeks = Array.from({ length: calendar.length / 7 }, (_, index) => calendar.slice(index * 7, index * 7 + 7));

  return (
    <div className="my-auto px-5 py-3 sm:px-6 lg:px-8" style={{ color: color.ink }} data-january-hours>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Image src="/logo-mark.svg" width={24} height={24} alt="" aria-hidden className="shrink-0 opacity-65" />
          <p className="text-[8px] font-semibold leading-relaxed tracking-[0.2em]" style={{ color: color.accent }}>
            SUNSHINE<br />SKIN CLINIC
          </p>
        </div>
        <span className="text-[10px] font-medium tabular-nums tracking-[0.14em]" style={{ color: color.muted }}>2027.01</span>
      </div>

      <h2 className="mt-3 break-keep text-[25px] font-medium leading-tight tracking-[-0.035em] sm:text-[27px]" style={{ color: color.title }}>{copy.title}</h2>
      <p className="mt-2 break-keep text-[10px] leading-relaxed" style={{ color: color.muted }}>{copy.subtitle}</p>
      <p className="mt-1.5 break-keep text-[10px] font-semibold leading-relaxed" style={{ color: color.closed }}>{copy.closedSummary}</p>

      <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-y py-2 text-[10px]" style={{ borderColor: color.rule }}>
        <dt style={{ color: color.muted }}>{copy.weekdays}</dt>
        <dd className="font-medium tabular-nums tracking-[0.025em]">{JANUARY_WEEKDAY_HOURS}</dd>
        <dt style={{ color: color.muted }}>{copy.saturday}</dt>
        <dd className="font-medium tabular-nums tracking-[0.025em]">{JANUARY_SATURDAY_HOURS}</dd>
      </dl>

      <table className="mt-3 w-full table-fixed border-collapse text-center" aria-label={copy.title}>
        <thead>
          <tr>
            {copy.weekdaysShort.map((day, index) => (
              <th key={index} scope="col" className="border-b pb-2 text-[10px] font-medium"
                style={{ color: index === 0 ? color.closed : color.accent, borderColor: color.rule }}>{day}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, weekIndex) => (
            <tr key={weekIndex}>
              {week.map((day, dayIndex) => {
                const closed = day !== null && (JANUARY_CLOSED_DAYS as readonly number[]).includes(day);
                return (
                  <td key={dayIndex} data-calendar-day={day ?? undefined} data-closed={closed || undefined}
                    className="h-[44px] border-b px-0 pb-1 pt-1 align-top" style={{ borderColor: color.rule }}>
                    {day !== null && <>
                      <time dateTime={`2027-01-${String(day).padStart(2, "0")}`}
                        className="mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular-nums"
                        style={closed ? { background: color.closedFill, color: color.closedText, fontWeight: 600 } : undefined}>
                        {day}
                      </time>
                      {closed && <span className="mt-0.5 block text-[8px] font-medium leading-tight" style={{ color: color.closed }}>
                        <span aria-hidden>{copy.closed}</span>
                        <span className="sr-only">{day === 1 ? copy.newYear : copy.closed}</span>
                      </span>}
                    </>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
