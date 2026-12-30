"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { hideAllToday, isHiddenToday } from "@/lib/popup-prefs";
import { tr } from "@/lib/event-popup-i18n";
import {
  NEW_YEAR_GREETING_POPUP_ID, NEW_YEAR_GREETING_POSTER,
  NEW_YEAR_GREETING_POSTER_SIZE, newYearGreetingCopy,
} from "@/lib/new-year-greeting";

/** A full-frame greeting, not an offer or a new event-board publication. */
export function NewYearGreetingPopup({ onClose }: { onClose: () => void }) {
  const locale = useLocale();
  const copy = newYearGreetingCopy(locale);
  const [visible, setVisible] = useState(false);
  const dialog = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isHiddenToday(NEW_YEAR_GREETING_POPUP_ID)) onClose();
    else setVisible(true);
  }, [onClose]);

  useEffect(() => {
    if (!visible) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab") return;
      const buttons = dialog.current?.querySelectorAll<HTMLButtonElement>("button");
      const first = buttons?.[0];
      const last = buttons?.[buttons.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [visible, onClose]);

  if (!visible) return null;

  function closeToday() {
    hideAllToday();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/45 p-3">
      <button type="button" tabIndex={-1} aria-label={tr("팝업 닫기", locale)}
        onClick={onClose} className="absolute inset-0 h-full w-full cursor-default" />
      <section ref={dialog} role="dialog" aria-modal="true" aria-labelledby="new-year-greeting-title"
        data-new-year-greeting
        className="relative overflow-hidden rounded-[1.5rem] bg-[#f7efdf] shadow-2xl shadow-black/35"
        style={{ width: `min(480px, calc(100vw - 24px), calc((100svh - 72px) * ${NEW_YEAR_GREETING_POSTER_SIZE.width} / ${NEW_YEAR_GREETING_POSTER_SIZE.height}))` }}>
        <div className="sr-only">
          <h2 id="new-year-greeting-title">{copy.title}</h2>
          <p>{copy.intro}</p>
          {copy.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
        <Image src={NEW_YEAR_GREETING_POSTER} alt="" aria-hidden="true"
          width={NEW_YEAR_GREETING_POSTER_SIZE.width} height={NEW_YEAR_GREETING_POSTER_SIZE.height}
          unoptimized loading="eager" className="block h-auto w-full object-contain" draggable={false} />
        <div className="flex border-t border-[#dfd3bd] text-[11px] text-[#55483d]">
          <button type="button" onClick={closeToday}
            className="min-h-11 flex-1 px-3 transition hover:bg-[#efe3cf] focus-visible:outline focus-visible:-outline-offset-4 focus-visible:outline-[#8d283f]">
            {tr("오늘 하루 보지 않기", locale)}
          </button>
          <button ref={closeButton} type="button" onClick={onClose}
            className="min-h-11 flex-1 px-3 font-semibold transition hover:bg-[#efe3cf] focus-visible:outline focus-visible:-outline-offset-4 focus-visible:outline-[#8d283f]">
            {tr("닫기", locale)}
          </button>
        </div>
      </section>
    </div>
  );
}
