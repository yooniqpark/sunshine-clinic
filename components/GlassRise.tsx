"use client";

import { useEffect, useRef } from "react";

/**
 * 스크롤 시 유리(글래스) 패널 섹션이 아래에서 부드럽게 올라오는 래퍼.
 * 이전 섹션 위로 살짝 겹치며(-mt) 반투명 블러 패널로 떠오른다.
 */
export function GlassRise({
  id,
  className = "",
  children,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let releaseTimer: ReturnType<typeof setTimeout> | undefined;
    let nearViewport = true;
    const release = () => {
      clearTimeout(releaseTimer);
      delete el.dataset.rising;
    };
    const transitionEnd = (event: TransitionEvent) => {
      if (event.target === el && (event.propertyName === "transform" || event.propertyName === "opacity")) release();
    };
    const visibility = () => {
      el.dataset.glassOffscreen = String(!nearViewport || document.hidden);
    };
    const motionChange = () => { if (motion.matches) release(); };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            if (!motion.matches && !el.classList.contains("in")) {
              el.dataset.rising = "true";
              releaseTimer = setTimeout(release, 1100);
            }
            el.classList.add("in");
            io.disconnect();
          }
        }
      },
      { threshold: 0.08 }
    );
    io.observe(el);
    // Warm the original blur before it can enter the screen; do not change its
    // visible strength or the reveal observer's original 8% threshold.
    const proximity = new IntersectionObserver(([entry]) => {
      nearViewport = entry.isIntersecting;
      visibility();
    }, { rootMargin: "200px" });
    proximity.observe(el);
    el.addEventListener("transitionend", transitionEnd);
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", motionChange);
    return () => {
      io.disconnect();
      proximity.disconnect();
      release();
      el.removeEventListener("transitionend", transitionEnd);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", motionChange);
    };
  }, []);

  return (
    <section ref={ref} id={id} className={`glass-rise ${className}`}>
      {children}
    </section>
  );
}
