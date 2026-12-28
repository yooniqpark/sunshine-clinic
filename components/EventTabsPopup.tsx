"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { ACTIVE_POPUP_EVENTS, type PopupEvent } from "@/lib/event-popup";
import { ListTable, MatrixTable } from "@/components/EventPriceTables";
import { localizeEvent, tr } from "@/lib/event-popup-i18n";
import { hideAllToday, isHiddenToday } from "@/lib/popup-prefs";
import { EXAM_POSTER_QUALITY, EXAM_WINTER_POSTER } from "@/lib/winter-notices";
import { JANUARY_EVENT_POSTER, JANUARY_MANAGED_SLUG } from "@/lib/january-event";
import { JanuaryEventCover } from "@/components/JanuaryEventCover";

const POPUP_ID = "sunshine-events-2026-v4";

/**
 * 이벤트 팝업 — 상단(모바일)·좌측(데스크톱) 탭으로 이벤트를 오가고,
 * 포스터에서 CTA를 누르면 가격표로 전환된다. 데스크톱은 포스터·가격표 좌우 분할.
 */
export function EventTabsPopup({
  onClose,
  events: suppliedEvents,
  localized = false,
}: {
  onClose?: () => void;
  events?: PopupEvent[];
  localized?: boolean;
} = {}) {
  const locale = useLocale();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(true);
  const [eventIdx, setEventIdx] = useState(0);
  const [showPrice, setShowPrice] = useState(false); // 모바일은 모든 언어에서 사진부터 표시
  const [catIdx, setCatIdx] = useState(0);

  // 가격 숫자·표 구조는 그대로 두고 문구만 로케일에 맞춰 바꾼 사본을 쓴다
  const events = useMemo(() => {
    const source = suppliedEvents?.length ? suppliedEvents : ACTIVE_POPUP_EVENTS;
    return localized ? source : source.map((event) => localizeEvent(event, locale));
  }, [locale, localized, suppliedEvents]);
  const ev = events[eventIdx];
  const t = ev.theme;
  const category = ev.categories[Math.min(catIdx, ev.categories.length - 1)];

  useEffect(() => {
    setMounted(true);
    const hidden = isHiddenToday(POPUP_ID);
    setOpen(!hidden);
    if (hidden) onClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function dismiss() {
    setOpen(false);
    onClose?.();
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!mounted || !open) return null;

  // 뒤이어 뜰 안내 팝업까지 함께 숨긴다
  function closeToday() {
    hideAllToday();
    dismiss();
  }

  // 닫기 → 아직 못 본 이벤트가 있으면 그 이벤트를 먼저 보여준다
  function nextOrClose() {
    if (eventIdx < events.length - 1) {
      selectEvent(eventIdx + 1);
      return;
    }
    dismiss();
  }

  function selectEvent(i: number) {
    setEventIdx(i);
    setCatIdx(0);
    setShowPrice(false);
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/40 px-7 py-3 sm:p-8">
      <button
        type="button"
        aria-label={tr("팝업 닫기", locale)}
        onClick={dismiss}
        className="absolute inset-0 h-full w-full cursor-default"
      />

      <div className="pointer-events-auto relative flex w-full max-w-[480px] flex-col sm:max-w-[520px] lg:h-[660px] lg:max-w-[1180px] lg:flex-row lg:overflow-hidden lg:rounded-[1.5rem] lg:shadow-2xl lg:shadow-black/40">
        {/* ── 데스크톱: 좌측 세로 탭 레일 ── */}
        <nav aria-label={tr("이벤트 전환", locale)} className="hidden w-[42px] shrink-0 flex-col lg:flex">
          {events.map((e, i) => {
            const on = i === eventIdx;
            return (
            <button
              key={e.id}
              type="button"
              onClick={() => selectEvent(i)}
              aria-current={on ? "true" : undefined}
              className={`relative flex flex-1 items-center justify-center rounded-l-[14px] text-[9px] font-bold tracking-[0.2em] transition-all ${
                on ? "shadow-[-3px_0_10px_rgba(20,14,8,0.3)]" : ""
              }`}
              style={{
                background: e.theme.tab,
                color: e.theme.tabText,
                // 위 탭이 아래 탭 위로 겹치도록 순서대로 쌓고, 선택된 탭만 맨 앞으로
                marginTop: i === 0 ? 0 : -14,
                zIndex: on ? events.length + 1 : events.length - i,
              }}
            >
              <span
                className="flex items-center gap-2.5 whitespace-nowrap"
                style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
              >
                <span className="text-[7.5px] opacity-60">{String(i + 1).padStart(2, "0")}</span>
                {e.tabLabel}
              </span>
            </button>
            );
          })}
        </nav>

        {/* ── 모바일: 지면 위로 솟은 매거진 인덱스 탭 (겹쳐 물리고 선택된 탭이 앞으로) ── */}
        <nav aria-label={tr("이벤트 전환", locale)} className={events.length > 3 ? "grid grid-cols-4 items-end lg:hidden" : "flex items-end lg:hidden"}>
          {events.map((e, i) => {
            const on = i === eventIdx;
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => selectEvent(i)}
                aria-current={on ? "true" : undefined}
                className={`relative min-w-0 rounded-t-[10px] pb-[7px] font-bold tracking-[0.16em] transition-all ${events.length > 3 ? "px-1.5 text-[7.5px]" : "px-[22px] text-[8.5px]"} ${
                  on ? "pt-4 shadow-[-3px_-2px_8px_rgba(20,14,8,0.28)]" : "pt-2"
                }`}
                style={{
                  background: e.theme.tab,
                  color: e.theme.tabText,
                  // 왼쪽 탭이 오른쪽 탭 위로 겹치도록 순서대로 쌓고, 선택된 탭만 맨 앞으로
                  marginLeft: events.length > 3 || i === 0 ? 0 : -20,
                  zIndex: on ? events.length + 1 : events.length - i,
                }}
              >
                {String(i + 1).padStart(2, "0")} {e.tabShort ?? e.tabLabel}
              </button>
            );
          })}
        </nav>

        {/* 모바일은 탭이 얹힌 지면처럼 위쪽 모서리를 직각으로 둔다.
            높이는 dvh가 아니라 svh — dvh는 주소창이 접히고 펴질 때 값이 바뀌어
            처음엔 작게 떴다가 스크롤하면 커지는 현상이 생긴다. */}
        <div className="relative flex h-[86svh] max-h-[620px] min-h-[420px] w-full flex-col overflow-hidden rounded-b-[1.5rem] shadow-2xl shadow-black/35 lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1 lg:flex-row lg:rounded-none lg:shadow-none">
          {/* ── 포스터 (모바일: 가격표 보기 전 / 데스크톱: 항상) ── */}
          <div
            data-event-poster
            className={`relative min-h-0 flex-1 flex-col lg:w-[410px] lg:flex-none ${showPrice ? "hidden lg:block" : "flex lg:block"}`}
            style={{ background: ev.posterBg ?? t.panel }}
          >
            {/* 천장 여백을 쓰는 커버는 모든 폭에서 상단 유지. 다른 커버의 기존 배치는 유지한다. */}
            {ev.posterOverlay && ev.id === JANUARY_MANAGED_SLUG && ev.poster === JANUARY_EVENT_POSTER ? (
              <JanuaryEventCover overlay={ev.posterOverlay} period={ev.period} />
            ) : ev.posterOverlay && (
              <div
                data-event-poster-copy
                data-event-poster-copy-placement={ev.posterOverlay.placement ?? "responsive"}
                className={`pointer-events-none absolute inset-x-0 top-0 z-10 px-6 pb-10 pt-5 lg:px-8 ${ev.posterOverlay.placement === "top"
                  ? "lg:pt-8"
                  : "bg-gradient-to-b from-[#142b43]/75 via-[#142b43]/35 to-transparent lg:bottom-0 lg:top-auto lg:bg-gradient-to-t lg:from-[#2a1c12]/85 lg:via-[#2a1c12]/45 lg:pb-10 lg:pt-20"}`}
              >
                <p className={`text-[10px] font-bold tracking-[0.2em] lg:tracking-[0.3em] ${ev.posterOverlay.tone === "ink" ? "text-[#23344b]/75" : "text-white/75 lg:text-white/65"}`}>
                  {ev.posterOverlay.kicker}
                </p>
                <div className={`mt-2 flex flex-wrap gap-x-2 font-serif text-[25px] leading-tight lg:mt-0 lg:block lg:text-[28px] ${ev.posterOverlay.tone === "ink" ? "text-[#23344b]" : "text-white"}`}>
                  {ev.posterOverlay.titleLines.map((line) => (
                    <p key={line} className="break-keep lg:mt-1.5">{line}</p>
                  ))}
                </div>
                {ev.posterOverlay.sub && (
                  <p className={`mt-2 break-keep text-xs leading-relaxed lg:mt-2.5 lg:text-[9.5px] lg:font-semibold lg:tracking-[0.28em] ${ev.posterOverlay.tone === "ink" ? "text-[#23344b]/80" : "text-white/85 lg:text-white/60"}`}>
                    {ev.posterOverlay.sub}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowPrice(true)}
              aria-label={`${ev.tabLabel} ${tr("가격표 보기", locale)}`}
              className="relative block min-h-0 w-full flex-1 overflow-hidden lg:h-[660px] lg:cursor-default"
            >
              <Image
                src={ev.poster}
                alt={ev.posterAlt}
                fill
                priority
                sizes={ev.poster === EXAM_WINTER_POSTER ? "(min-width: 1024px) 530px, 100vw" : "(min-width: 1024px) 410px, 100vw"}
                quality={ev.poster === EXAM_WINTER_POSTER ? EXAM_POSTER_QUALITY : undefined}
                className={
                  ev.posterFit === "contain"
                    ? // 모바일은 위로 붙여 남는 여백이 아래 그라데이션·문구 쪽으로 가게 한다
                      "object-contain object-top lg:object-center"
                    : "object-cover object-center lg:object-top"
                }
                draggable={false}
              />
            </button>

            {ev.posterOverlay?.label && (
              <p
                data-event-poster-label
                className="pointer-events-none absolute inset-x-0 top-[54%] z-10 -translate-y-1/2 px-4 text-center text-[26px] font-semibold tracking-[0.08em] text-white [text-shadow:0_2px_12px_rgba(30,25,20,0.65)] lg:text-[30px]"
              >
                {ev.posterOverlay.label}
              </p>
            )}

            {/* 포스터 위 볼록 유리 CTA — 모바일 전용.
                ctaTopPct가 있으면 포스터 구도(화살표 등)에 맞춰 그 위치에, 없으면 하단에 둔다. */}
            <div
              className={`absolute inset-x-4 lg:hidden ${ev.ctaTopPct == null ? "bottom-4" : ""}`}
              style={ev.ctaTopPct == null ? undefined : { top: `${ev.ctaTopPct}%` }}
            >
              <button
                type="button"
                onClick={() => setShowPrice(true)}
                className="group mx-auto flex items-center gap-2.5 rounded-full border px-6 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] backdrop-blur-[2px] transition"
                style={{ borderColor: ev.ctaBorder ?? t.accent, color: t.ink, background: ev.ctaFill }}
              >
                <span>{ev.ctaLabel}</span>
                <span aria-hidden style={{ color: t.accent }}>
                  →
                </span>
              </button>
            </div>
          </div>

          {/* 모바일 포스터 화면 하단 바 */}
          {!showPrice && (
            <div
              className="flex shrink-0 items-center justify-between px-5 py-2.5 text-[11px] lg:hidden"
              style={{ background: t.footBg, color: t.footText }}
            >
              <button type="button" onClick={closeToday} className="transition hover:opacity-80">
                {tr("오늘 하루 보지 않기", locale)}
              </button>
              <button
                type="button"
                onClick={nextOrClose}
                className="font-semibold transition hover:opacity-80"
                style={{ color: t.footStrong }}
              >
                {tr("닫기", locale)}
              </button>
            </div>
          )}

          {/* ── 가격 패널 ── */}
          <div
            data-event-price-panel
            className={`flex min-h-0 min-w-0 flex-1 flex-col ${showPrice ? "flex" : "hidden lg:flex"}`}
            style={{ background: t.panel }}
          >
            <PriceHeader ev={ev} />

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2 pt-3 sm:px-7 lg:px-9 lg:pt-5">
              <p
                className="text-[9px] font-bold tracking-[0.2em] lg:text-[10px]"
                style={{ color: t.accent }}
              >
                {category.kicker}
              </p>
              <h3 className="mt-1 text-lg font-extrabold lg:text-2xl" style={{ color: t.ink }}>
                {category.name}
              </h3>
              <p className="mt-1 break-keep text-[10.5px] lg:text-xs" style={{ color: t.meta }}>
                {category.copy}
              </p>

              <div className="mt-3 lg:mt-4">
                {category.columns ? (
                  <MatrixTable category={category} theme={t} />
                ) : (
                  <ListTable category={category} theme={t} />
                )}
              </div>

              {ev.closingCopy.trim() && <p
                className="mt-3 whitespace-pre-line rounded-xl px-4 py-2.5 text-[10px] leading-relaxed lg:mt-4 lg:text-[11px]"
                style={{ background: t.noteBg, color: t.noteText }}
              >
                {ev.closingCopy}
              </p>}
            </div>

            {/* 카테고리 탭 — 하나뿐이면 고를 것이 없으므로 숨긴다 */}
            {ev.categories.length > 1 && (
            <div
              className="grid shrink-0 border-t"
              style={{
                gridTemplateColumns: `repeat(${ev.categories.length > 6 ? 4 : ev.categories.length}, minmax(0,1fr))`,
                borderColor: t.line,
              }}
            >
              {ev.categories.map((c, i) => {
                const on = i === catIdx;
                return (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setCatIdx(i)}
                    aria-current={on ? "true" : undefined}
                    className="min-w-0 px-1 pb-[7px] pt-2 text-center transition lg:px-1.5 lg:pb-[9px] lg:pt-2.5"
                    style={{
                      background: on ? t.catOnBg : t.catBg,
                      color: on ? t.catOnText : t.catText,
                    }}
                  >
                    <span className="block text-[8px] font-bold tracking-[0.14em] lg:text-[9px]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className={`mt-0.5 block text-[10px] font-bold leading-tight lg:text-xs ${ev.categories.length > 3 ? "break-words" : "break-keep"}`}>
                      {c.name}
                    </span>
                  </button>
                );
              })}
            </div>
            )}

            {/* 하단 바 */}
            <div
              className="flex shrink-0 items-center justify-between px-5 py-2.5 text-[11px] lg:px-9"
              style={{ background: t.footBg, color: t.footText }}
            >
              <button type="button" onClick={closeToday} className="transition hover:opacity-80">
                {tr("오늘 하루 보지 않기", locale)}
              </button>
              <button
                type="button"
                onClick={nextOrClose}
                className="font-semibold transition hover:opacity-80"
                style={{ color: t.footStrong }}
              >
                {tr("닫기", locale)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PriceHeader({ ev }: { ev: PopupEvent }) {
  const t = ev.theme;
  return (
    <header
      className="relative shrink-0 border-b px-5 pb-3 pt-4 sm:px-7 lg:px-9 lg:pb-4 lg:pt-6"
      style={{ borderColor: t.line }}
    >
      <div
        className="flex items-center justify-between text-[9px] font-semibold tracking-[0.14em] lg:text-[10px]"
        style={{ color: t.meta }}
      >
        <span>{ev.period}</span>
        <span>{ev.vatNote}</span>
      </div>
    </header>
  );
}
