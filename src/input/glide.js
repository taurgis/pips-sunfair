/** @file The park glides on after a flick, and stops soon: a child should not have to catch it. */

/** Slower than this at letting go, in pixels a ms, and nothing glides. */
const LEAST = 0.3;
const MOST = 2;
/** The speed falls to a third in this many ms, and the glide never takes longer than `LONGEST`. */
const FADE = 100;
const LONGEST = 400;
/** A finger that stood still this long before it left did not flick. */
const RESTED = 80;

/**
 * @param {(dx: number, dy: number) => void} pan
 * @param {{ now(): number, frame(run: () => void): () => void }} clock
 * @param {() => boolean} calm whether motion is calm now: then the park stops where the finger left it
 */
export function createGlide(pan, clock, calm) {
  /** @type {(() => void)|null} */
  let cancel = null;

  function stop() {
    cancel?.();
    cancel = null;
  }

  return {
    stop,
    /** @param {{ t: number, x: number, y: number }[]} trail the last places of the finger */
    start(trail) {
      stop();
      const end = trail[trail.length - 1];
      const from = trail.find((point) => end.t - point.t <= 100);
      if (!end || calm() || clock.now() - end.t > RESTED || from === end) return;
      const dt = Math.max(16, end.t - from.t);
      let vx = (end.x - from.x) / dt;
      let vy = (end.y - from.y) / dt;
      const speed = Math.hypot(vx, vy);
      if (speed < LEAST) return;
      const slow = Math.min(1, MOST / speed);
      vx *= slow;
      vy *= slow;
      const started = clock.now();
      let last = started;
      const step = () => {
        const now = clock.now();
        const passed = Math.min(50, now - last);
        last = now;
        pan(vx * passed, vy * passed);
        const fade = Math.exp(-passed / FADE);
        vx *= fade;
        vy *= fade;
        cancel = now - started < LONGEST && Math.hypot(vx, vy) > 0.05 ? clock.frame(step) : null;
      };
      cancel = clock.frame(step);
    },
  };
}
