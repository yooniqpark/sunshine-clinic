"use client";

import { useEffect, useRef } from "react";
import { bindSplashPlayback } from "@/lib/splash-video";

export function ResponsiveSplashVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    return bindSplashPlayback(
      ref.current,
      window.matchMedia("(prefers-reduced-motion: reduce)"),
      window.matchMedia("(min-width: 640px)"),
    );
  }, []);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster="/splash-poster-v1.webp"
      aria-hidden="true"
      tabIndex={-1}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
    >
      <source media="(min-width: 640px)" src="/splash.webm?v=2" type="video/webm" />
      <source src="/splash-mobile.webm?v=2" type="video/webm" />
    </video>
  );
}
