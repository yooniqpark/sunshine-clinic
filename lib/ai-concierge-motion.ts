/** Fictional cheek detail with top-left daylight, never a patient/result image. */
export const AI_CONCIERGE_IMAGE = "/clinic/ai-sunlight-cheek-v3.webp";
export const AI_CONCIERGE_FONT_STYLESHEET = "https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&display=swap";

export type ConciergeMotionState = { inView: boolean; hidden: boolean; reducedMotion: boolean };

export function conciergeSceneShouldAnimate(state: ConciergeMotionState) {
  return state.inView && !state.hidden && !state.reducedMotion;
}

/** Small, bounded light offsets: input never moves the model or the text. */
export function conciergeLightOffset(x: number, y: number) {
  const clamp = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : .5;
  return { x: (clamp(x) - .5) * 48, y: (clamp(y) - .5) * 32 };
}
