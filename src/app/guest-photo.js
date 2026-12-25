/**
 * @file The moment of the photo of a wish that came true. Who sits or stands is taken as soon as the view is there; who
 * rides, when they come past the front: lowest on the screen and nearest to who looks.
 */

/** @typedef {import('./game.js').Desk} Desk */

/** Seconds the view has to come to the guest. */
const SETTLE = 1.5;
/** So long (seconds) a ride is watched to see how near to the front a guest comes, and so long it may take at most. */
const WATCH = 7;
const LONGEST = 20;
/** So many ticks after getting on a guest sits, and so many before getting off the photo cannot wait. */
const SEATED = 10;
const LAST = 4;
/** As near to the best as counts, in tiles. */
const NEAR = 0.12;

/** @param {Desk} desk @param {(n: number) => void} shoot */
export function createSitting(desk, shoot) {
  /** @type {{ n: number, seconds: number, watched: number, best: number, before: number }|null} */
  let next = null;
  const where = /** @type {any} */ ({});

  function take() {
    const { n } = /** @type {NonNullable<typeof next>} */ (next);
    next = null;
    shoot(n);
  }

  return {
    /** @param {number} n the visitor whose picture is wanted */
    wait(n) {
      next = { n, seconds: 0, watched: 0, best: -Infinity, before: -Infinity };
    },
    /** On every frame. @param {number} dt seconds */
    step(dt) {
      if (!next) return;
      // The park was left, or another day is on the screen.
      if (!desk.plan) {
        next = null;
        return;
      }
      next.seconds += dt;
      if (next.seconds < SETTLE || desk.sun.dragging) return;
      const spot = desk.view.spotOf(next.n, desk.t);
      const riding = spot && desk.plan.where(next.n, desk.t, where)?.doing === 'ride';
      const leg = riding ? desk.plan.visitor(next.n).legs.find((one) => one.kind === 'ride' && desk.t >= one.from && desk.t < one.to) : null;
      if (!spot || !leg || next.seconds > LONGEST || desk.t >= leg.to - LAST) return take();
      if (desk.t < leg.from + SEATED) return;
      // Near the front and low: what is lowest on the screen for who sits on a horse, in a car or in a gondola.
      const near = spot[0] + spot[1] - (spot[2] ?? 0) * 2;
      next.watched += dt;
      const there = next.watched > WATCH && near >= next.best - NEAR && near <= next.before;
      next.best = Math.max(next.best, near);
      next.before = near;
      if (there) take();
    },
  };
}
