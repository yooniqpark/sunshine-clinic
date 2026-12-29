"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import styles from "./PhilosophyLines.module.css";

/**
 * OUR PHILOSOPHY — 스크롤 스크럽 단어 리빌.
 * 스크롤 진행에 맞춰 단어가 앞에서부터 순서대로 흐릿함(블러·저채도) → 선명한 색으로
 * 살아난다. 강조 단어는 브랜드 컬러로 마무리.
 */
type Token = { w: string; suffix?: string; accent?: boolean; br?: boolean; keepWithNext?: boolean };

const TOKENS_BY_LOCALE: Record<string, Token[]> = {
  ko: [
    { w: "과잉" },
    { w: "진료보다" },
    { w: "필요한", accent: true, keepWithNext: true },
    { w: "진료", suffix: "를", accent: true, br: true },
    { w: "화려한" },
    { w: "광고보다" },
    { w: "검증된", accent: true, keepWithNext: true },
    { w: "결과", suffix: "를", accent: true, br: true },
    { w: "일시적" },
    { w: "개선보다" },
    { w: "건강한", accent: true, keepWithNext: true },
    { w: "변화", suffix: "를", accent: true },
  ],
  en: [
    { w: "Necessary", accent: true },
    { w: "care", accent: true },
    { w: "over" },
    { w: "excess,", br: true },
    { w: "proven", accent: true },
    { w: "results", accent: true },
    { w: "over" },
    { w: "ads,", br: true },
    { w: "healthy", accent: true },
    { w: "change", accent: true },
    { w: "over" },
    { w: "quick" },
    { w: "fixes" },
  ],
  ja: [
    { w: "過剰な" },
    { w: "診療より" },
    { w: "必要な", accent: true },
    { w: "診療", suffix: "を", accent: true, br: true },
    { w: "派手な" },
    { w: "広告より" },
    { w: "確かな", accent: true },
    { w: "結果", suffix: "を", accent: true, br: true },
    { w: "一時的な" },
    { w: "改善より" },
    { w: "健やかな", accent: true },
    { w: "変化", suffix: "を", accent: true },
  ],
  zh: [
    { w: "不过度诊疗，" },
    { w: "只做", },
    { w: "必要的治疗", accent: true, br: true },
    { w: "不靠华丽广告，" },
    { w: "只凭" },
    { w: "可靠结果", accent: true, br: true },
    { w: "不求一时改善，" },
    { w: "追求" },
    { w: "健康改变", accent: true },
  ],
};

function renderWord(token: Token, index: number) {
  return (
    <span
      data-wi={index}
      className={token.accent ? "philo-word text-brand-dark" : "philo-word text-ink"}
    >
      {token.w}
      {token.suffix ? <span className="text-ink">{token.suffix}</span> : null}
    </span>
  );
}

export function PhilosophyLines() {
  const ref = useRef<HTMLHeadingElement>(null);
  const locale = useLocale();
  const TOKENS = TOKENS_BY_LOCALE[locale] ?? TOKENS_BY_LOCALE.ko;

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const words = [...root.querySelectorAll<HTMLElement>("[data-wi]")];
    const n = words.length;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (motion.matches) {
        words.forEach(w => w.style.setProperty("--wp", "1"));
        return;
      }
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight;
      // 화면 하단 90% 지점에 들어올 때 시작 → 상단 35% 지점에서 완료 (한 템포 빠르게)
      const p = Math.min(1, Math.max(0, (vh * 0.9 - rect.top) / (vh * 0.62)));
      for (let i = 0; i < n; i++) {
        const local = Math.min(1, Math.max(0, p * (n + 2) - i));
        words[i].style.setProperty("--wp", local.toFixed(3));
      }
    };
    const onScroll = () => {
      if (inView && !document.hidden && !motion.matches && !raf) raf = requestAnimationFrame(update);
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const visibility = () => { if (document.hidden) stop(); else if (inView) update(); };
    const motionChange = () => { stop(); update(); };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      stop();
      update();
    }, { rootMargin: "200px" });
    observer.observe(root);
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", motionChange);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", motionChange);
      observer.disconnect();
      stop();
    };
  }, [locale]);

  return (
    <h2
      ref={ref}
      className="mt-8 font-title text-3xl font-normal leading-[1.35] tracking-tight lg:text-[3rem] lg:leading-[1.3]"
    >
      {TOKENS.map((tk, i) => {
        if (TOKENS[i - 1]?.keepWithNext) return null;
        const next = tk.keepWithNext ? TOKENS[i + 1] : undefined;
        return (
          <span key={i}>
            {next ? (
              <span className={styles.phrase}>
                {renderWord(tk, i)}{" "}{renderWord(next, i + 1)}
              </span>
            ) : renderWord(tk, i)}
            {(next ?? tk).br ? <br /> : " "}
          </span>
        );
      })}
    </h2>
  );
}
