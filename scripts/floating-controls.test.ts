import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { observeMobileContactHeight } from "../components/floating-control-layout";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const property = "--sunshine-mobile-contact-height";

function environment(previous = "", withObserver = true) {
  const globals = Object.fromEntries(["document", "window", "ResizeObserver"].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const values = new Map<string, string>(previous ? [[property, previous]] : []);
  const priorities = new Map<string, string>(previous ? [[property, "important"]] : []);
  const listeners = new Map<string, () => void>();
  let height = 98, callback: (() => void) | undefined, observed: unknown, observedBox: string | undefined, disconnected = false;
  const element = { getBoundingClientRect: () => ({ height }) } as HTMLElement;
  const style = {
    getPropertyValue: (key: string) => values.get(key) ?? "",
    getPropertyPriority: (key: string) => priorities.get(key) ?? "",
    setProperty: (key: string, value: string, priority = "") => { values.set(key, value); priorities.set(key, priority); },
    removeProperty: (key: string) => { values.delete(key); priorities.delete(key); },
  };
  Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { style } } });
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    addEventListener: (type: string, handler: () => void) => listeners.set(type, handler),
    removeEventListener: (type: string, handler: () => void) => { if (listeners.get(type) === handler) listeners.delete(type); },
  } });
  Object.defineProperty(globalThis, "ResizeObserver", { configurable: true, value: withObserver ? class {
    constructor(handler: () => void) { callback = handler; }
    observe(target: unknown, options?: ResizeObserverOptions) { observed = target; observedBox = options?.box; }
    disconnect() { disconnected = true; }
  } : undefined });
  return {
    element, values, priorities, listeners,
    observed: () => observed, observedBox: () => observedBox, disconnected: () => disconnected,
    resize: (next: number) => { height = next; callback?.(); },
    windowResize: (next: number) => { height = next; listeners.get("resize")?.(); },
    restore: () => { for (const [key, descriptor] of Object.entries(globals)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    } },
  };
}

test("mobile docking measures the real bar and retains its space while chat temporarily hides it", () => {
  const env = environment();
  try {
    const cleanup = observeMobileContactHeight(env.element);
    assert.equal(env.observed(), env.element);
    assert.equal(env.observedBox(), "border-box", "Safe-area padding participates in the observed height");
    assert.equal(env.values.get(property), "98px");
    env.resize(132.2); assert.equal(env.values.get(property), "133px");
    env.resize(0); assert.equal(env.values.get(property), "133px", "Opening chat cannot collapse the docking baseline");
    env.resize(98); assert.equal(env.values.get(property), "98px");
    cleanup();
    assert.equal(env.disconnected(), true); assert.equal(env.listeners.size, 0); assert.equal(env.values.has(property), false);
    env.resize(150); assert.equal(env.values.has(property), false, "Late observer callbacks cannot rewrite an unmounted layout");
  } finally { env.restore(); }
});

test("measurement restores a prior variable and supports browsers without ResizeObserver", () => {
  const env = environment("120px", false);
  try {
    const cleanup = observeMobileContactHeight(env.element);
    assert.equal(env.values.get(property), "98px");
    env.windowResize(140); assert.equal(env.values.get(property), "140px");
    cleanup();
    assert.equal(env.values.get(property), "120px"); assert.equal(env.priorities.get(property), "important");
    assert.equal(env.listeners.size, 0);
  } finally { env.restore(); }
  assert.doesNotThrow(() => observeMobileContactHeight(null)());
});

test("one scoped docking module aligns mobile controls and keeps desktop orb/return centers level", () => {
  const css = read("components/FloatingControls.module.css");
  assert.match(css, /--dock-right: max\(16px, env\(safe-area-inset-right, 0px\)\)/);
  assert.match(css, /--dock-control-size: 44px/);
  assert.match(css, /--dock-bar-height: var\(--sunshine-mobile-contact-height, calc\(96px \+ env\(safe-area-inset-bottom, 0px\)\)\)/);
  assert.match(css, /\.rail\s*\{\s*right: var\(--dock-right\);\s*bottom: calc\(var\(--dock-bar-height\) \+ var\(--dock-bar-gap\) \+ var\(--dock-control-size\) \+ var\(--dock-gap\)\)/);
  assert.match(css, /\.scrollTop\s*\{\s*right: var\(--dock-right\);\s*bottom: calc\(var\(--dock-bar-height\) \+ var\(--dock-bar-gap\)\)/);
  assert.match(css, /@media \(min-width: 1024px\)/);
  assert.match(css, /right: calc\(var\(--dock-right\) \+ var\(--dock-orb-size\) \+ var\(--dock-gap\)\)/);
  assert.match(css, /bottom: calc\(var\(--dock-bottom\) \+ 8px\)/);
  assert.match(css, /\.mobileBar\s*\{[\s\S]*?padding-bottom: env\(safe-area-inset-bottom, 0px\)/);
  assert.match(css, /\.chatDock\s*\{\s*padding-bottom: env\(safe-area-inset-bottom, 0px\)/);
});

test("the shared layout keeps existing chat actions, visibility flags and keyboard offset", () => {
  const widget = read("components/ChatWidget.tsx"), top = read("components/ScrollToTop.tsx");
  assert.match(widget, /data-floating-control-rail className=\{`\$\{floatingStyles\.rail\}/);
  assert.match(top, /\$\{floatingStyles\.scrollTop\} scroll-top-btn fixed/);
  assert.match(widget, /ref=\{mobileContactRef\}\s*data-mobile-contact-bar/);
  assert.match(widget, /useEffect\(\(\) => observeMobileContactHeight\(mobileContactRef\.current\), \[\]\)/);
  assert.match(widget, /\$\{floatingStyles\.mobileBar\}/);
  assert.match(widget, /\$\{floatingStyles\.chatDock\}/);
  assert.match(widget, /style=\{kbOffset \? \{ transform: `translateY\(-\$\{kbOffset\}px\)` \} : undefined\}/);
  for (const selector of ["data-social-speed-dial", "data-contact-speed-dial"]) {
    const start = widget.indexOf(selector), section = widget.slice(start, widget.indexOf(">", start));
    assert.match(section, /aria-hidden=\{!desktopOpen \|\| chatOpen\}/);
    assert.match(section, /inert=\{!desktopOpen \|\| chatOpen\}/);
  }
  assert.match(widget, /actions\.filter\(\(a\) => a\.key !== "booking" && a\.key !== "phone"\)\.map/);
  assert.equal((widget.match(/<ClinicSocialLinks\b/g) || []).length, 1);
});

test("home contact sections cannot collapse the shared contact dial and move the social shortcuts", () => {
  const css = read("app/globals.css");
  assert.doesNotMatch(css, /body:has\([^)]*data-home-closing[^)]*data-phase=["']contact["'][^)]*\)\s*\[data-contact-speed-dial\]/);
});

test("closed mobile action pills extend touch targets without restyling the chat input toolbar", () => {
  const widget = read("components/ChatWidget.tsx"), css = read("components/FloatingControls.module.css");
  const closed = widget.slice(widget.indexOf("data-mobile-contact-bar"));
  assert.equal((widget.match(/floatingStyles\.mobileActions/g) || []).length, 1);
  assert.match(closed, /\$\{floatingStyles\.mobileActions\} grid grid-cols-3 gap-1\.5/);
  assert.match(css, /\.mobileActions > :is\(a, button\)\s*\{\s*position: relative;\s*touch-action: manipulation/);
  assert.match(css, /\.mobileActions > :is\(a, button\)::before\s*\{[^}]*height: 44px/);
  assert.doesNotMatch(css.match(/\.mobileActions > :is\(a, button\)::before\s*\{([^}]*)\}/)?.[1] ?? "", /background|border:/);
});
