"use client";

import { useCallback, useEffect, useState } from "react";
import { EventTabsPopup } from "@/components/EventTabsPopup";
import type { PopupEvent } from "@/lib/event-popup";
import { useLocale } from "next-intl";
import { NoticeEventPopup } from "@/components/NoticeEventPopup";
import { decemberNoticeCopy, isDecemberNoticeActive } from "@/lib/winter-notices";
import { isJanuaryNoticeActive, januaryNoticeCopy } from "@/lib/january-notice";
import { NewYearGreetingPopup } from "@/components/NewYearGreetingPopup";
import { isNewYearGreetingActive, nextNewYearGreetingBoundary } from "@/lib/new-year-greeting";

type HomePopupStage = "pending" | "greeting" | "events" | "december" | "january" | "done";

/** Scheduled greeting first, then the unchanged offers and monthly schedule. */
export function HomePopups({ events }: { events?: PopupEvent[] }) {
  const locale = useLocale();
  // Decide after hydration so an old server/browser snapshot cannot flash the wrong popup.
  const [stage, setStage] = useState<HomePopupStage>("pending");
  const closeGreeting = useCallback(() => setStage("events"), []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wasActive: boolean | undefined;
    function recheck() {
      const now = new Date();
      const active = isNewYearGreetingActive(now);
      const becameActive = active && wasActive === false;
      wasActive = active;
      setStage(current => {
        if (current === "pending" || becameActive) return active ? "greeting" : "events";
        if (current === "greeting" && !active) return "events";
        return current;
      });
      clearTimeout(timer);
      const boundary = nextNewYearGreetingBoundary(now);
      if (boundary !== null) {
        timer = setTimeout(recheck, Math.min(boundary - now.getTime(), 2_147_483_647));
      }
    }
    recheck();
    window.addEventListener("focus", recheck);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", recheck);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, []);

  if (stage === "pending" || stage === "done") return null;
  if (stage === "greeting") return <NewYearGreetingPopup onClose={closeGreeting} />;
  if (stage === "january") return <NoticeEventPopup
    popupId="january-hours-2027-v1" variant="january"
    ariaLabel={januaryNoticeCopy(locale).title} onClose={() => setStage("done")} />;
  if (stage === "december") return <NoticeEventPopup
    popupId="december-hours-2026-v1" variant="december"
    ariaLabel={decemberNoticeCopy(locale).title} onClose={() => setStage("done")} />;

  return <EventTabsPopup onClose={() => setStage(isJanuaryNoticeActive() ? "january" : isDecemberNoticeActive() ? "december" : "done")}
    events={events} localized={Boolean(events?.length)} />;
}
