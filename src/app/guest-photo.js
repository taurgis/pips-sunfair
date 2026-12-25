/**
 * @file The moment of the photo of a wish that came true. Who sits or stands is taken as soon as the view is there. Who
 * rides is watched for a while, and of the moments that were looked at the best is kept: they look our way, and nothing
 * crosses their head.
 */

/** @typedef {import('./game.js').Desk} Desk */

/** Seconds the view has to come to the guest. */
const SETTLE = 1.5;
/** So long (seconds) a ride is watched, so often it is looked at, and so long it may take at most. */
const WATCH = 22;
const EVERY = 0.7;
const LONGEST = 34;
/** So many ticks after getting on a guest sits, and so many before getting off the photo cannot wait. */
const SEATED = 10;
const LAST = 4;
/** So many pixels of eyes are as good as it gets. */
const EYES = 300;

/**
 * @param {Desk} desk
 * @param {(n: number, made?: Blob) => void} shoot takes the photo, with the picture that was kept, or of what there is now
 * @param {() => number[]} size width and height of the picture of a photo
 */
export function createSitting(desk, shoot, size) {
  /** @type {{ n: number, from: number, seconds: number, watched: number, wait: number, best: { score: number, file: () => Blob }|null }|null} */
  let next = null;
  const where = /** @type {any} */ ({});

  function take() {
    const { n, best } = /** @type {NonNullable<typeof next>} */ (next);
    next = null;
    shoot(n, best?.file());
  }

  return {
    /** @param {number} n the visitor whose picture is wanted @param {number} [from] the tick before which it is not worth it */
    wait(n, from = 0) {
      next = { n, from, seconds: 0, watched: 0, wait: 0, best: null };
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
      if (next.seconds > LONGEST) return take();
      if (desk.t < next.from) return;
      const riding = desk.plan.where(next.n, desk.t, where)?.doing === 'ride';
      const leg = riding ? desk.plan.visitor(next.n).legs.find((one) => one.kind === 'ride' && desk.t >= one.from && desk.t < one.to) : null;
      if (!leg || desk.t >= leg.to - LAST) return take();
      if (desk.t < leg.from + SEATED) return;
      next.watched += dt;
      next.wait -= dt;
      if (next.wait > 0) return;
      next.wait = EVERY;
      const [width, height] = size();
      const pose = desk.view.pose?.(next.n, width, height);
      if (!pose) return take();
      /* Much of their head, turned our way, with eyes to be seen: a pole before a face hides them. */
      const score = pose.clear * (0.05 + Math.max(0, pose.facing)) * (0.5 + Math.min(pose.eyes, EYES) / EYES);
      if (!next.best || score > next.best.score) next.best = { score, file: pose.file };
      if (next.watched > WATCH) take();
    },
  };
}
