"use client";

import { useState } from "react";
import { EventTabsPopup } from "@/components/EventTabsPopup";
import type { PopupEvent } from "@/lib/event-popup";
import { useLocale } from "next-intl";
import { NoticeEventPopup } from "@/components/NoticeEventPopup";
import { decemberNoticeCopy, isDecemberNoticeActive } from "@/lib/winter-notices";

/** Promotions first, followed by the time-limited December clinic notice. */
export function HomePopups({ events }: { events?: PopupEvent[] }) {
  const [stage, setStage] = useState<"events" | "december" | "done">("events");
  const locale = useLocale();

  if (stage === "done") return null;
  if (stage === "december") return <NoticeEventPopup
    popupId="december-hours-2026-v1" variant="december"
    ariaLabel={decemberNoticeCopy(locale).title} onClose={() => setStage("done")} />;

  return <EventTabsPopup onClose={() => setStage(isDecemberNoticeActive() ? "december" : "done")}
    events={events} localized={Boolean(events?.length)} />;
}
