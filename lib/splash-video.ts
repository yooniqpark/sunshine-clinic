type SplashDocument = Pick<Document, "hidden" | "addEventListener" | "removeEventListener">;
type SplashLifecycle = Pick<Window, "addEventListener" | "removeEventListener">;

/** Select one native <source>, and keep hidden/reduced-motion pages from decoding it. */
export function bindSplashPlayback(
  video: HTMLVideoElement,
  motion: MediaQueryList,
  viewport: MediaQueryList,
  page: SplashDocument = document,
  lifecycle: SplashLifecycle = window,
) {
  let disposed = false;
  let pageActive = true;
  let sourceChanged = false;
  const shouldPlay = () => !disposed && pageActive && !page.hidden && !motion.matches;
  const sync = () => {
    if (!shouldPlay()) { video.pause(); return; }
    if (sourceChanged) { video.load(); sourceChanged = false; }
    void video.play().then(() => {
      if (!shouldPlay()) video.pause();
    }).catch(() => { /* Keep the approved poster when autoplay is unavailable. */ });
  };
  const resize = () => { sourceChanged = true; sync(); };
  const hide = () => { pageActive = false; video.pause(); };
  const show = () => { pageActive = true; sync(); };
  motion.addEventListener("change", sync);
  viewport.addEventListener("change", resize);
  page.addEventListener("visibilitychange", sync);
  lifecycle.addEventListener("pagehide", hide);
  lifecycle.addEventListener("pageshow", show);
  sync();
  return () => {
    disposed = true;
    motion.removeEventListener("change", sync);
    viewport.removeEventListener("change", resize);
    page.removeEventListener("visibilitychange", sync);
    lifecycle.removeEventListener("pagehide", hide);
    lifecycle.removeEventListener("pageshow", show);
    video.pause();
  };
}
