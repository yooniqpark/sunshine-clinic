const CONTACT_HEIGHT_PROPERTY = "--sunshine-mobile-contact-height";

/** Keep shortcuts clear of the actual bar, including font changes and device safe areas. */
export function observeMobileContactHeight(element: HTMLElement | null): () => void {
  if (!element) return () => {};
  const root = document.documentElement;
  const previous = root.style.getPropertyValue(CONTACT_HEIGHT_PROPERTY);
  const priority = root.style.getPropertyPriority(CONTACT_HEIGHT_PROPERTY);
  let active = true;
  const update = () => {
    if (!active) return;
    const height = Math.ceil(element.getBoundingClientRect().height);
    // The bar hides while chat is open; retain its docking space until it returns.
    if (height > 0) root.style.setProperty(CONTACT_HEIGHT_PROPERTY, `${height}px`);
  };
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
  update();
  if (observer) {
    try { observer.observe(element, { box: "border-box" }); }
    catch { observer.observe(element); }
  }
  window.addEventListener("resize", update, { passive: true });
  return () => {
    active = false;
    observer?.disconnect();
    window.removeEventListener("resize", update);
    if (previous) root.style.setProperty(CONTACT_HEIGHT_PROPERTY, previous, priority);
    else root.style.removeProperty(CONTACT_HEIGHT_PROPERTY);
  };
}
