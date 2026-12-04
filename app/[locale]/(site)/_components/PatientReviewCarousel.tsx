"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { reviewFrameDistance, wrapReviewOffset } from "@/lib/review-carousel";
import styles from "./PatientReviews.module.css";

type Controls = { previous: string; next: string; pause: string; play: string; carousel: string };
type TrackMetrics = { start: number; length: number; step: number };

export function PatientReviewCarousel({ children, count, controls, intro }: {
  children: ReactNode; count: number; controls: Controls; intro?: ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const mainSet = useRef<HTMLDivElement>(null);
  const afterSet = useRef<HTMLDivElement>(null);
  const metrics = useRef<TrackMetrics>({ start: 0, length: 0, step: 0 });
  const navigationFrame = useRef<number | null>(null);
  const navigating = useRef(false);
  const hovered = useRef(false);
  const focused = useRef(false);
  const touching = useRef(false);
  const resumeAt = useRef(0);
  const trackId = useId();
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [looping, setLooping] = useState(false);
  const [inView, setInView] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReduced(media.matches);
    const visibility = () => setDocumentVisible(!document.hidden);
    const release = () => { touching.current = false; resumeAt.current = Date.now() + 1000; };
    const resize = new ResizeObserver(() => {
      const first = mainSet.current?.firstElementChild as HTMLElement | null;
      if (!first) return;
      const gap = parseFloat(getComputedStyle(element).columnGap) || 16;
      const step = first.getBoundingClientRect().width + gap;
      const canLoop = count > 1 && step * count - gap > element.clientWidth + 2;
      setLooping(canLoop);
      if (looping && canLoop) {
        const start = first.offsetLeft;
        const end = (afterSet.current?.firstElementChild as HTMLElement | null)?.offsetLeft ?? start + step * count;
        const old = metrics.current;
        const phase = old.length > 0 ? (wrapReviewOffset(element.scrollLeft, old.start, old.length) - old.start) / old.length : 0;
        metrics.current = { start, length: end - start, step };
        element.scrollLeft = start + phase * (end - start);
      } else {
        metrics.current = { start: 0, length: 0, step };
      }
    });
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    queueMicrotask(() => { motion(); visibility(); });
    media.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    resize.observe(element);
    observer.observe(element);
    return () => {
      resize.disconnect(); observer.disconnect(); media.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pointerup", release); window.removeEventListener("pointercancel", release);
    };
  }, [count, looping]);

  useEffect(() => () => { if (navigationFrame.current !== null) cancelAnimationFrame(navigationFrame.current); }, []);

  useEffect(() => {
    if (paused || reduced || !looping || !inView || !documentVisible) return;
    const element = track.current;
    if (!element) return;
    let frame = 0;
    let previous: number | null = null;
    let position = element.scrollLeft;
    let written = element.scrollLeft;
    function flow(now: number) {
      if (!element) return;
      const { start, length } = metrics.current;
      if (!length || hovered.current || focused.current || touching.current || navigating.current || Date.now() < resumeAt.current) {
        previous = null; position = element.scrollLeft; written = element.scrollLeft;
      } else {
        if (Math.abs(element.scrollLeft - written) > 2) position = element.scrollLeft;
        if (previous !== null) {
          position = wrapReviewOffset(position + reviewFrameDistance(now - previous), start, length);
          element.scrollLeft = position;
          written = element.scrollLeft;
        }
        previous = now;
      }
      frame = requestAnimationFrame(flow);
    }
    frame = requestAnimationFrame(flow);
    return () => cancelAnimationFrame(frame);
  }, [paused, reduced, looping, inView, documentVisible]);

  function move(direction: number) {
    const element = track.current;
    if (!element) return;
    const { start, length, step } = metrics.current;
    if (!length) return;
    resumeAt.current = Date.now() + 3500;
    if (navigationFrame.current !== null) cancelAnimationFrame(navigationFrame.current);
    const from = element.scrollLeft;
    if (reduced) {
      element.scrollLeft = wrapReviewOffset(from + direction * step, start, length);
      navigating.current = false;
      return;
    }
    navigating.current = true;
    const began = performance.now();
    function advance(now: number) {
      if (!element) return;
      const progress = Math.min(1, (now - began) / 480);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.scrollLeft = wrapReviewOffset(from + direction * step * eased, start, length);
      if (progress < 1) navigationFrame.current = requestAnimationFrame(advance);
      else { navigating.current = false; navigationFrame.current = null; }
    }
    navigationFrame.current = requestAnimationFrame(advance);
  }

  return (
    <div className={styles.carousel}
      onPointerEnter={event => { if (event.pointerType === "mouse") hovered.current = true; }}
      onPointerLeave={event => { if (event.pointerType === "mouse") hovered.current = false; }}
      onFocusCapture={event => { focused.current = event.target instanceof HTMLElement && event.target.matches(":focus-visible"); }}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) focused.current = false; }}>
      <div className={styles.intro}>
        {intro}
        {looping && !reduced && (
          <button className={styles.pauseButton} type="button" aria-controls={trackId} title={paused ? controls.play : controls.pause}
            aria-label={paused ? controls.play : controls.pause} aria-pressed={paused} data-review-pause onClick={() => setPaused(!paused)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{paused ? <path d="m9 6 9 6-9 6Z" /> : <path d="M9 6v12M15 6v12" />}</svg>
          </button>
        )}
      </div>
      <div className={styles.viewport} data-review-viewport>
        <div id={trackId} ref={track} className={styles.track} data-review-track data-review-count={count} data-looping={looping}
          role="group" aria-label={controls.carousel} tabIndex={0}
          onPointerDown={() => { touching.current = true; resumeAt.current = Date.now() + 3500; }}
          onWheel={() => { resumeAt.current = Date.now() + 3500; }}
          onScroll={event => {
            const element = event.currentTarget;
            const { start, length } = metrics.current;
            if (length && !navigating.current && (element.scrollLeft < start || element.scrollLeft >= start + length)) {
              element.scrollLeft = wrapReviewOffset(element.scrollLeft, start, length);
            }
          }}
          onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(event.key === "ArrowLeft" ? -1 : 1); } }}>
          {looping && <div className={styles.set} aria-hidden="true" inert data-review-clone>{children}</div>}
          <div ref={mainSet} className={styles.set} data-review-main-set>{children}</div>
          {looping && <div ref={afterSet} className={styles.set} aria-hidden="true" inert data-review-clone>{children}</div>}
        </div>
        {looping && <>
          <button className={styles.arrow + " " + styles.previous} type="button" aria-controls={trackId} aria-label={controls.previous} data-review-direction="previous" onClick={() => move(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
          </button>
          <button className={styles.arrow + " " + styles.next} type="button" aria-controls={trackId} aria-label={controls.next} data-review-direction="next" onClick={() => move(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
          </button>
        </>}
      </div>
    </div>
  );
}
