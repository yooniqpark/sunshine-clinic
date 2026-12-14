"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { AI_CONCIERGE_IMAGE, conciergeLightOffset, conciergeSceneShouldAnimate } from "@/lib/ai-concierge-motion";
import styles from "./AiConcierge.module.css";

/** Sharp still artwork with native, display-rate sunlight instead of slowed video. */
export function AiConciergeScene() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = ref.current;
    const section = scene?.closest<HTMLElement>("[data-ai-concierge]");
    if (!scene || !section) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const entries = Array.from(section.querySelectorAll<HTMLElement>("[data-ai-enter]"));
    let inView = false;
    let revealed = false;
    let pointerFrame = 0;
    let fallbackFrame = 0;
    let fallbackFrameSecond = 0;
    let pointer = { x: .5, y: .5 };

    const allowed = () => conciergeSceneShouldAnimate({ inView, hidden: document.hidden, reducedMotion: reducedMotion.matches });
    const resetLight = () => {
      scene.style.setProperty("--light-x", "0px");
      scene.style.setProperty("--light-y", "0px");
    };
    const pointerMove = (event: PointerEvent) => {
      if (!allowed() || event.pointerType !== "mouse") return;
      const rect = section.getBoundingClientRect();
      pointer = { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        if (!allowed()) return;
        const offset = conciergeLightOffset(pointer.x, pointer.y);
        scene.style.setProperty("--light-x", `${offset.x}px`);
        scene.style.setProperty("--light-y", `${offset.y}px`);
      });
    };
    const pointerLeave = () => { cancelAnimationFrame(pointerFrame); pointerFrame = 0; resetLight(); };
    const finish = (element: HTMLElement) => { element.dataset.aiIn = "true"; };
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      section.dataset.aiEntered = "true";
      if (reducedMotion.matches) { entries.forEach(finish); return; }
      fallbackFrame = requestAnimationFrame(() => {
        fallbackFrameSecond = requestAnimationFrame(() => {
          for (const element of entries) {
            const animations = typeof element.getAnimations === "function" ? element.getAnimations() : [];
            if (!animations.some(animation => animation.playState === "running" || animation.playState === "finished")) finish(element);
          }
        });
      });
    };
    const sync = () => {
      scene.dataset.motion = reducedMotion.matches ? "reduced" : document.hidden ? "hidden" : inView ? "active" : "offscreen";
      if (!allowed()) pointerLeave();
      if (reducedMotion.matches) entries.forEach(finish);
    };
    const animationEnd = (event: AnimationEvent) => {
      if (event.target instanceof HTMLElement && event.target.hasAttribute("data-ai-enter")) finish(event.target);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .08;
      if (inView) reveal();
      sync();
    }, { threshold: .08 });
    observer.observe(section);
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    section.addEventListener("animationend", animationEnd);
    section.addEventListener("pointermove", pointerMove);
    section.addEventListener("pointerleave", pointerLeave);
    sync();

    return () => {
      observer.disconnect();
      cancelAnimationFrame(pointerFrame);
      cancelAnimationFrame(fallbackFrame);
      cancelAnimationFrame(fallbackFrameSecond);
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
      section.removeEventListener("animationend", animationEnd);
      section.removeEventListener("pointermove", pointerMove);
      section.removeEventListener("pointerleave", pointerLeave);
    };
  }, []);

  return (
    <div ref={ref} className={styles.art} aria-hidden="true" data-ai-scene>
      <div className={styles.artImage}>
        <Image src={AI_CONCIERGE_IMAGE} alt="" fill sizes="100vw" className={styles.skin} />
      </div>
      <div className={styles.sunbeam} data-ai-sunbeam />
      <div className={styles.sunlight} data-ai-sunlight />
    </div>
  );
}
