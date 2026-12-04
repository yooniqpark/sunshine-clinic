type Scheduler = {
  request: (callback: (timestamp: number) => void) => number;
  cancel: (id: number) => void;
};

/** A stopped animation owns no frame and never catches up after becoming visible. */
export function createVisibleAnimationLoop(
  draw: (elapsed: number, timestamp: number) => void,
  scheduler: Scheduler,
) {
  let frame: number | null = null;
  let running = false;
  let previous: number | null = null;
  let generation = 0;

  const schedule = () => {
    const current = generation;
    frame = scheduler.request(timestamp => {
      if (!running || current !== generation) return;
      frame = null;
      const elapsed = previous === null ? 0 : Math.min(64, Math.max(0, timestamp - previous));
      previous = timestamp;
      draw(elapsed, timestamp);
      if (running && current === generation) schedule();
    });
  };

  return {
    start() {
      if (running) return;
      running = true;
      previous = null;
      generation++;
      schedule();
    },
    stop() {
      running = false;
      previous = null;
      generation++;
      if (frame !== null) scheduler.cancel(frame);
      frame = null;
    },
  };
}
