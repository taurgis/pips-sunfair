/** @file A way over the paths, one quarter a tick, around whoever has reserved it already. */
import { LAST } from './constants.js';
import { onward, round } from './cells.js';
import { FAR } from './fields.js';

const WAITS = 24;
const WIDTH = 12;
const LONGEST = 500;

/**
 * @param {ReturnType<import('./lanes.js').createLanes>} lanes
 */
export function createWalker(lanes) {
  const free = (c, t) => !lanes.taken(c, t);

  /** From c at tick t along the shortest way, one quarter aside when somebody is there. Null when that fails. */
  function straight(n, c, t, field) {
    const way = [c];
    while (field[c] > 0) {
      t++;
      if (t >= LAST - 2 || way.length > LONGEST) return null;
      const r = round(c);
      const o = onward(c);
      const dr = field[r];
      const dn = o < 0 ? 32001 : field[o];
      let next = dr < dn || (dr === dn && ((n + t) & 1)) ? r : o;
      if (next < 0 || field[next] > FAR || !free(next, t)) {
        next = next === r ? o : r;
        if (next < 0 || !free(next, t) || field[next] > Math.min(dr, dn) + 4) return null;
      }
      c = next;
      way.push(c);
    }
    return way;
  }

  /**
   * As `straight`, but waits or goes a round when the way is not free at once. The body is at c at
   * tick s already. Gives the cells from s on, or null.
   */
  function seek(n, c, s, field) {
    if (field[c] > FAR) return null;
    let front = [{ c, back: null }];
    for (let k = 0; k < WAITS && front.length; k++) {
      const next = [];
      const seen = new Set();
      for (const node of front) {
        const way = straight(n, node.c, s + k, field);
        if (way) {
          const before = [];
          for (let e = node; e.back; e = e.back) before.push(e.back.c);
          return before.reverse().concat(way);
        }
        for (const g of [round(node.c), onward(node.c), node.c]) {
          if (g >= 0 && field[g] <= FAR && !seen.has(g) && next.length < WIDTH && free(g, s + k + 1)) {
            seen.add(g);
            next.push({ c: g, back: node });
          }
        }
      }
      front = next;
    }
    return null;
  }

  return {
    free,
    straight,
    seek,
    take(cells, s) {
      for (let k = 0; k < cells.length; k++) lanes.set(cells[k], s + k);
    },
    /** Lets go of the cells after the one at tick s + keep. */
    cut(cells, s, keep) {
      for (let k = keep + 1; k < cells.length; k++) lanes.clear(cells[k], s + k);
    },
  };
}
