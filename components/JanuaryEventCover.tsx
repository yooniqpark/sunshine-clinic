import type { PopupEvent } from "@/lib/event-popup";

/** Live text over the supplied, text-free artwork stays sharp and localizable. */
export function JanuaryEventCover({ overlay, period }: {
  overlay: NonNullable<PopupEvent["posterOverlay"]>;
  period: string;
}) {
  return (
    <div data-january-event-cover className="pointer-events-none absolute inset-x-0 top-[12%] z-10 px-8 pb-8 text-center text-[#382f26] sm:top-[17%]">
      <p className="text-[8px] font-semibold tracking-[0.22em] text-[#4f4434]">{overlay.kicker}</p>
      <p className="mt-4 font-serif text-[76px] leading-none tracking-[-0.06em] text-[#3f6955] sm:text-[92px]">2027</p>
      <div className="mt-5 space-y-1 font-serif text-[28px] font-medium leading-[1.2] tracking-[-0.035em] sm:text-[34px]">
        {overlay.titleLines.map(line => <p key={line} className="break-keep">{line}</p>)}
      </div>
      <p className="mx-auto mt-5 max-w-[18em] break-keep text-[11px] font-medium leading-relaxed text-[#382f26]">{overlay.sub}</p>
      <p className="mt-5 text-[10px] font-semibold tabular-nums tracking-[0.08em] text-[#382f26]">{period}</p>
    </div>
  );
}
