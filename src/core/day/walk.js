/**
 * @file A way over the paths, one quarter a tick, along the shortest road and one aside when somebody is
 * there. When that does not work out, whoever asked tries again a tick later from where they are safe.
 */
import { LAST } from './constants.js';
import { onward, round } from './cells.js';
import { FAR } from './fields.js';

const LONGEST = 600;
/** So many ticks of one way somebody waits at most before a closed crossing. */
const PATIENCE = 24;

/**
 * @param {ReturnType<import('./lanes.js').createLanes>} lanes
 * @param {ReturnType<import('./lanes.js').createSides>} sides
 */
export function createWalker(lanes, sides) {
  const way = new Uint16Array(LONGEST);
  /** What is closed for a train: before that one stands and waits. */
  let barrier = null;
  /* A long body needs a quarter from the tick before to the tick after: nobody comes within two quarters of it. */
  const free = (c, t, long) => !lanes.taken(c, t) && (!long || (!lanes.taken(c, t - 1) && !lanes.taken(c, t + 1)));
  const set = (c, t, long) => {
    lanes.set(c, t);
    if (long) {
      lanes.set(c, t - 1);
      lanes.set(c, t + 1);
    }
  };

  /** From c at tick t to the goal of `field`. Gives the quarters, one a tick, or null. */
  function straight(n, c, t, field, long) {
    if (field[c] > FAR) return null;
    way[0] = c;
    let length = 1;
    let patience = PATIENCE;
    while (field[c] > 0) {
      t++;
      if (t >= LAST - 2 || length >= LONGEST) return null;
      const r = round(c);
      const o = onward(c);
      const dr = field[r];
      const dn = o < 0 ? 32001 : field[o];
      let next = dr < dn || (dr === dn && ((n + t) & 1)) ? r : o;
      if (patience && next >= 0 && field[next] <= FAR && barrier?.(next, t) && free(c, t, long)) {
        patience--;
        next = c;
      } else if (next < 0 || field[next] > FAR || !free(next, t, long)) {
        next = next === r ? o : r;
        if (next < 0 || field[next] > (dr < dn ? dr : dn) + 4 || !free(next, t, long)) return null;
      }
      c = next;
      way[length++] = c;
    }
    return way.slice(0, length);
  }

  return {
    free,
    straight,
    sides,
    /** @param {(c: number, t: number) => number} closed */
    crossings(closed) { barrier = closed; },
    /** One more tick on a quarter: whoever steps on or off a path from the side needs it that long. */
    hold: (c, t) => lanes.set(c, t),
    letGo: (c, t) => lanes.clear(c, t),
    take(cells, s, long) {
      for (let k = 0; k < cells.length; k++) set(cells[k], s + k, long);
    },
    /** Lets go of the cells after the one at tick s + keep. */
    cut(cells, s, keep) {
      for (let k = keep + 1; k < cells.length; k++) lanes.clear(cells[k], s + k);
    },
  };
}
