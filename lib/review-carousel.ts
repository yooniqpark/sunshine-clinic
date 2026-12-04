/** Map any offset into the equivalent position of the central review set. */
export function wrapReviewOffset(value: number, start: number, length: number) {
  if (!Number.isFinite(value) || !Number.isFinite(start) || !Number.isFinite(length) || length <= 0) return start;
  return start + (((value - start) % length) + length) % length;
}

/** A fixed gentle speed, independent of monitor refresh rate or background pauses. */
export function reviewFrameDistance(elapsedMs: number) {
  return Math.max(0, Math.min(elapsedMs, 64)) * 0.024;
}
