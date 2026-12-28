"use client";

import { useState } from "react";
import { EventTabsPopup } from "@/components/EventTabsPopup";
import type { PopupEvent } from "@/lib/event-popup";
import { useLocale } from "next-intl";
import { NoticeEventPopup } from "@/components/NoticeEventPopup";
import { decemberNoticeCopy, isDecemberNoticeActive } from "@/lib/winter-notices";
import { isJanuaryNoticeActive, januaryNoticeCopy } from "@/lib/january-notice";

/** Offers first, followed by the newest announced monthly schedule. */
export function HomePopups({ events }: { events?: PopupEvent[] }) {
  const locale = useLocale();
  const [stage, setStage] = useState<"events" | "december" | "january" | "done">("events");

  if (stage === "done") return null;
  if (stage === "january") return <NoticeEventPopup
    popupId="january-hours-2027-v1" variant="january"
    ariaLabel={januaryNoticeCopy(locale).title} onClose={() => setStage("done")} />;
  if (stage === "december") return <NoticeEventPopup
    popupId="december-hours-2026-v1" variant="december"
    ariaLabel={decemberNoticeCopy(locale).title} onClose={() => setStage("done")} />;

  return <EventTabsPopup onClose={() => setStage(isJanuaryNoticeActive() ? "january" : isDecemberNoticeActive() ? "december" : "done")}
    events={events} localized={Boolean(events?.length)} />;
}
