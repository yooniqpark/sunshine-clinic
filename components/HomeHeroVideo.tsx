"use client";

import { useEffect, useRef } from "react";

/** Keep the existing full-frame hero, without decoding video outside its viewport. */
export function HomeHeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let disposed = false;
    const shouldPlay = () => !disposed && inView && !document.hidden && !motion.matches;
    const sync = () => {
      if (!shouldPlay()) {
        video.pause();
        return;
      }
      void video.play().then(() => {
        if (!shouldPlay()) video.pause();
      }).catch(() => { /* The poster remains visible when autoplay is unavailable. */ });
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }, { threshold: 0.01 });
    const pause = () => video.pause();
    observer.observe(video);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", sync);
    return () => {
      disposed = true;
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", sync);
      video.pause();
    };
  }, []);

  return <video
    ref={ref}
    data-home-hero-video
    muted
    loop
    playsInline
    preload="metadata"
    poster="/clinic/hero-poster-v1.webp"
    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
  >
    <source media="(max-width: 767px)" src="/clinic/hero-1920-v1.mp4" type="video/mp4" />
    <source src="/clinic/hero-2400-v1.mp4" type="video/mp4" />
  </video>;
}
