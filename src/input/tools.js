/** @file Small things that the fingers on the park need: distances and angles, and the clock of a page. */
import { fromPixel } from '../shared/iso.js';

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

/** The way from one finger to the other as it lies on the ground, which is seen from the side. */
export const groundAngle = (dx, dy) => {
  const [x, y] = fromPixel(dx, dy);
  return Math.atan2(y, x);
};

/** A drawn line that ends on a button or off the park ends where it last was on the park. */
export function onTheGrass(line, over) {
  let n = line.length;
  while (n && !over(line[n - 1][0], line[n - 1][1])) n--;
  return line.slice(0, n);
}
