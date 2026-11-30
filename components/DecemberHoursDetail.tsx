"use client";

import { useLocale } from "next-intl";
import Image from "next/image";
import { DECEMBER_CLOSED_DAYS, DECEMBER_SATURDAY_HOURS, DECEMBER_WEEKDAY_HOURS, decemberNoticeCopy, getDecemberCalendar } from "@/lib/winter-notices";

export const DECEMBER_NOTICE_PALETTE = {
  paper: "#fcfbf8", ink: "#303632", muted: "#6d706b",
  accent: "#876b55", rule: "#e2ded6",
  closed: "#98544d", closedFill: "#f6ece7",
  tab: "#e9e1d7",
};

export function DecemberHoursDetail() {
  const copy = decemberNoticeCopy(useLocale());
  const color = DECEMBER_NOTICE_PALETTE;
  return (
    <div className="my-auto px-6 py-7 lg:px-8" style={{ color: color.ink }} data-december-hours>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Image src="/logo-mark.svg" width={27} height={27} alt="" aria-hidden className="shrink-0 opacity-65" />
          <p className="text-[8px] font-semibold leading-relaxed tracking-[0.2em]" style={{ color: color.accent }}>
            SUNSHINE<br />SKIN CLINIC
          </p>
        </div>
        <span className="text-[10px] font-medium tabular-nums tracking-[0.14em]" style={{ color: color.muted }}>2026.12</span>
      </div>
      <h2 className="mt-5 text-[27px] font-medium leading-tight tracking-[-0.035em]">{copy.title}</h2>
      <p className="mt-3 text-[11px] font-medium leading-relaxed" style={{ color: color.closed }}>{copy.closedSummary}</p>
      <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 border-y py-3 text-[11px]" style={{ borderColor: color.rule }}>
        <dt style={{ color: color.muted }}>{copy.weekdays}</dt>
        <dd className="font-medium tabular-nums tracking-[0.025em]">{DECEMBER_WEEKDAY_HOURS}</dd>
        <dt style={{ color: color.muted }}>{copy.saturday}</dt>
        <dd className="font-medium tabular-nums tracking-[0.025em]">{DECEMBER_SATURDAY_HOURS}</dd>
      </dl>
      <div className="mt-5 grid grid-cols-7 pb-2 text-center text-[10px] font-medium">
        {copy.weekdaysShort.map((day, index) => <span key={index} style={{ color: index === 0 ? color.closed : color.muted }}>{day}</span>)}
      </div>
      <div className="grid grid-cols-7 border-y text-center" style={{ borderColor: color.rule }}>
        {getDecemberCalendar().map((day, index) => {
          const closed = day !== null && (DECEMBER_CLOSED_DAYS as readonly number[]).includes(day);
          return (
            <div key={index} data-calendar-day={day ?? undefined} data-closed={closed || undefined}
              className="flex min-h-[57px] flex-col items-center pt-2 lg:min-h-[62px]"
              style={{ borderTop: index >= 7 ? `1px solid ${color.rule}` : undefined }}>
              {day && <>
                <span className="flex h-7 w-7 items-center justify-center rounded-full text-[13px] tabular-nums"
                  style={closed ? { background: color.closedFill, color: color.closed, fontWeight: 600 } : undefined}>{day}</span>
                {closed && <span className="mb-1 mt-0.5 break-keep text-[8px] font-medium leading-tight" style={{ color: color.closed }}>{day === 25 ? copy.christmas : copy.closed}</span>}
              </>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
