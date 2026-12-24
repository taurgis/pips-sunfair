/**
 * @file A way over the paths, one quarter a tick, along the shortest road and one aside when somebody is
 * there. When that does not work out, whoever asked tries again a tick later from where they are safe.
 */
import { LAST } from './constants.js';
import { onward, round } from './cells.js';
import { FAR } from './fields.js';

const LONGEST = 600;

/** @param {ReturnType<import('./lanes.js').createLanes>} lanes */
export function createWalker(lanes) {
  const way = new Uint16Array(LONGEST);
  const free = (c, t) => !lanes.taken(c, t);

  /** From c at tick t to the goal of `field`. Gives the quarters, one a tick, or null. */
  function straight(n, c, t, field) {
    if (field[c] > FAR) return null;
    way[0] = c;
    let length = 1;
    while (field[c] > 0) {
      t++;
      if (t >= LAST - 2 || length >= LONGEST) return null;
      const r = round(c);
      const o = onward(c);
      const dr = field[r];
      const dn = o < 0 ? 32001 : field[o];
      let next = dr < dn || (dr === dn && ((n + t) & 1)) ? r : o;
      if (next < 0 || field[next] > FAR || lanes.taken(next, t)) {
        next = next === r ? o : r;
        if (next < 0 || field[next] > (dr < dn ? dr : dn) + 4 || lanes.taken(next, t)) return null;
      }
      c = next;
      way[length++] = c;
    }
    return way.slice(0, length);
  }

  return {
    free,
    straight,
    /** One more tick on a quarter: whoever steps on or off a path from the side needs it that long. */
    hold: (c, t) => lanes.set(c, t),
    letGo: (c, t) => lanes.clear(c, t),
    take(cells, s) {
      for (let k = 0; k < cells.length; k++) lanes.set(cells[k], s + k);
    },
    /** Lets go of the cells after the one at tick s + keep. */
    cut(cells, s, keep) {
      for (let k = keep + 1; k < cells.length; k++) lanes.clear(cells[k], s + k);
    },
  };
}
