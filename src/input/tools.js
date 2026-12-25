/** @file Small things that the fingers on the park need: distances and angles, and the clock of a page. */

/** The least turn between two angles. */
export const turned = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const distance = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** The clock, timers and frames of the page. A test gives its own. */
export const pageClock = () => ({
  now: () => performance.now(),
  later(run, ms) {
    const id = setTimeout(run, ms);
    return () => clearTimeout(id);
  },
  frame(run) {
    const id = requestAnimationFrame(run);
    return () => cancelAnimationFrame(id);
  },
});

/** Whether this point of the screen still shows the park, and not a button or card over it. */
export const onPark = (canvas) => (x, y) => !document.elementFromPoint || document.elementFromPoint(x, y) === canvas;
