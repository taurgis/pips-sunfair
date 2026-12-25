/**
 * @file A finger that carries or draws near the edge of the screen takes the park along, slowly at first: so the rest
 * of the park is reached without letting go (docs/screen.md).
 */

/** So near to an edge, in pixels, the park slides. */
export const EDGE = 48;
/** At most so fast, in pixels a second; it starts after a moment and takes so long to go that fast, in ms. */
const FAST = 420;
const WAIT = 150;
const RAMP = 800;

/** How far into the margin of one side, from -1 to 1: more than 0 near the start, less near the end. */
const push = (value, size) => Math.max(-1, Math.min(1, value < EDGE ? (EDGE - value) / EDGE : Math.min(0, size - EDGE - value) / EDGE));

/**
 * @param {Object} world
 * @param {{ now(): number, frame(run: () => void): () => void }} world.clock
 * @param {{ innerWidth: number, innerHeight: number }} world.page
 * @param {(dx: number, dy: number) => void} world.slide the park goes so far, as a finger would push it
 */
export function createEdge({ clock, page, slide }) {
  /** @type {[number, number]|null} where the finger is, while that is near an edge */
  let at = null;
  let cancel = null;
  let since = 0;
  let last = 0;

  const near = ([x, y]) => [push(x, page.innerWidth), push(y, page.innerHeight)];

  function step() {
    cancel = null;
    if (!at) return;
    const now = clock.now();
    // A finger that only passes through the margin moves nothing.
    const far = (FAST * Math.max(0, Math.min(1, (now - since - WAIT) / RAMP)) * Math.min(50, now - last)) / 1000;
    last = now;
    const [dx, dy] = near(at);
    cancel = clock.frame(step);
    if (far) slide(dx * far, dy * far);
  }

  function stop() {
    at = null;
    cancel?.();
    cancel = null;
  }

  return {
    /** The finger is here now. @param {number} x @param {number} y */
    at(x, y) {
      // Past the edge of the screen is a finger that left, as it is for a place or a line.
      const gone = x < 0 || y < 0 || x > page.innerWidth || y > page.innerHeight;
      if (gone || !near([x, y]).some(Boolean)) {
        stop();
        return;
      }
      at = [x, y];
      if (cancel) return;
      since = last = clock.now();
      cancel = clock.frame(step);
    },
    stop,
  };
}
