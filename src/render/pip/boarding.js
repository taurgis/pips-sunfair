/**
 * @file Pip on his way into the front car, when the child is about to ride along: along the platform, and with a hop
 * into his seat, where he sits until the ride takes over. Times are of the screen: the day stands meanwhile.
 */
import { COUNTS, STRIDE } from './frames.js';

/** While he waits in his seat, in seconds: a blink every so often, and a paw to the child now and then. */
const BLINK = 0.14;
const BLINKS = 2.9;
const FIRST_WAVE = 1.8;
const WAVES = 8;
const SWING = [0, 1, 2, 3, 4, 3, 2, 1];
const PACE = 10;

/**
 * A piece of the way. `from`, `to`: x, height, y in tiles; `secs` it takes; `arc`: how high above the straight line a
 * hop goes, 0 to walk.
 * @typedef {{ from: number[], to: number[], secs: number, arc: number }} Leg
 */

/** The way (as of a picture: +x, +y, -x, -y) that looks most along (dx, dy). */
const towards = (dx, dy) => {
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 2;
  return dy >= 0 ? 1 : 3;
};

/**
 * @param {Leg[]} legs the first of them goes the way that the car looks, and so does Pip when he sits
 */
export function createBoarding(legs) {
  const [first] = legs;
  const face = towards(first.to[0] - first.from[0], first.to[2] - first.from[2]);
  /** The second of the screen at which he set out. */
  let since = /** @type {number|null} */ (null);
  let done = false;
  const spot = { x: 0, h: 0, y: 0, kind: /** @type {'walk'|'sit'|'blink'|'wave'} */ ('walk'), way: 0, n: 0 };

  /** How he sits after `waited` seconds: never like a picture that stands still. */
  function sit(waited) {
    const waving = Math.floor((waited - FIRST_WAVE) * PACE) % (WAVES * PACE);
    spot.way = face;
    spot.n = 0;
    // With his back to the child nobody sees him blink, and there is no picture of it.
    spot.kind = face < 2 && waited % BLINKS > BLINKS - BLINK ? 'blink' : 'sit';
    if (waited >= FIRST_WAVE && waving < SWING.length) {
      spot.kind = 'wave';
      spot.n = SWING[waving];
    }
  }

  return {
    get onWay() { return !done; },
    /** Where he is and how he stands at this second of the screen. @param {number} seconds */
    at(seconds) {
      since ??= seconds;
      let left = seconds - since;
      for (const { from, to, secs, arc } of legs) {
        if (left >= secs) {
          left -= secs;
          continue;
        }
        const f = Math.max(0, left / secs);
        const far = Math.hypot(to[0] - from[0], to[2] - from[2]);
        spot.x = from[0] + (to[0] - from[0]) * f;
        spot.h = from[1] + (to[1] - from[1]) * f + arc * 4 * f * (1 - f);
        spot.y = from[2] + (to[2] - from[2]) * f;
        spot.kind = 'walk';
        spot.way = towards(to[0] - from[0], to[2] - from[2]);
        // In the air his legs are stretched, as a fox's are over something.
        spot.n = Math.round((arc ? 0.25 : (f * far) / STRIDE) * COUNTS.walk) % COUNTS.walk;
        return spot;
      }
      done = true;
      [spot.x, spot.h, spot.y] = legs[legs.length - 1].to;
      sit(left);
      return spot;
    },
  };
}
