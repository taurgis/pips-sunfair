/**
 * @file Stops made in rails that follow a line: six straight tiles beside the rails, and two short pieces that lead
 * there and back. Everything else stays where the finger drew it.
 */
import { N, TILES } from '../../shared/iso.js';
import { HALT } from './constants.js';
import { claim } from './leg.js';
import { CORRIDOR, fieldOf, route } from './route.js';
import { settle } from './stops.js';
import { clipped } from './way.js';

/** So near an open end, in tiles, a stop takes the place of that end. */
const END = 6;
/** So many tiles of the rails before and after a stop are given up to lead there, few first. */
const MARGINS = [2, 4, 7, 11];
/** A piece that leads to a stop is short: a search that looks at more places than this has lost its way. */
const MOST = 5000;

/**
 * @typedef {{ tile: number, dir: number, halt: import('./stops.js').Spot|null }} Rail One tile of the way, with the
 *   direction into it, and the stop it is part of.
 * @typedef {{ rails: Rail[], closed: boolean }} Laid
 */

/** The place of the rail nearest to a tile. */
function nearestOn(rails, tile) {
  let best = 0;
  let far = Infinity;
  for (let k = 0; k < rails.length; k++) {
    const a = (rails[k].tile % N) - (tile % N);
    const b = Math.floor(rails[k].tile / N) - Math.floor(tile / N);
    if (a * a + b * b < far) {
      far = a * a + b * b;
      best = k;
    }
  }
  return best;
}

/**
 * What these rails, their bends and their platforms take, or null when they cross themselves. `gap`: the place that no
 * step leads into, where two runs of rails are put after one another.
 */
export function takenBy(rails, closed, gap = -1) {
  const used = new Uint8Array(TILES);
  for (const rail of rails) {
    if (used[rail.tile] === 1) return null;
    used[rail.tile] = 1;
  }
  for (let k = closed ? 0 : 1; k < rails.length; k++) {
    if (k === gap) continue;
    for (const corner of clipped(rails[(k + rails.length - 1) % rails.length].tile, rails[k].dir)) {
      if (used[corner] === 1) return null;
      used[corner] = 2;
    }
  }
  for (const halt of new Set(rails.map((rail) => rail.halt))) {
    if (!halt) continue;
    if (halt.platform.some((tile) => used[tile])) return null;
    for (const tile of [...halt.platform, ...(halt.lane ?? [])]) used[tile] = 1;
  }
  return used;
}

/**
 * A short piece of rails from one tile and direction to another, clear of `used`.
 * @yields {void}
 */
function* join(map, room, from, to) {
  const found = yield* route(map, room, from, { tile: to.tile, dir: to.dir });
  if (!found) return null;
  const steps = found.slice(1).map(([tile, dir], i) => /** @type {[number, number, number]} */ ([found[i][0], dir, tile]));
  const arrive = steps.pop();
  if (!claim(map.used, steps) || clipped(arrive[0], arrive[1]).some((corner) => map.used[corner] === 1)) return null;
  return steps.map(([, dir, tile]) => ({ tile, dir, halt: null }));
}

/**
 * The rails with this spot made into a stop, giving up `margin` tiles on either side of it; null when that does not fit.
 * @param {Uint8Array} ground @param {ReturnType<typeof import('./route.js').searchRoom>} room
 * @param {Laid} laid @param {import('./stops.js').Spot} spot @param {number} margin
 * @yields {void}
 * @returns {Generator<void, Laid|null>}
 */
function* spliced(ground, room, { rails, closed }, spot, margin) {
  const n = rails.length;
  const s0 = nearestOn(rails, spot.rails[0]);
  const s1 = nearestOn(rails, spot.rails[HALT - 1]);
  const span = closed ? (s1 - s0 + n) % n : s1 - s0;
  if (span < 0 || span > HALT * 3) return null;
  const [i, j] = [s0 - margin, s0 + span + margin];
  if (closed && j - i >= n - 3) return null;
  const at = (k) => rails[((k % n) + n) % n];
  // A stop is left as it is, with the straight step behind it.
  for (let k = closed ? i : Math.max(0, i); k < j; k++) if (at(k).halt) return null;
  // At the open end of a line nothing leads on: the stop is the end of the rails.
  // A stop near the open end of a line is its end: what lies beyond it is given up.
  const [head, tail] = [closed || (i > 0 && s0 > END), closed || (j < n - 1 && s0 + span < n - 1 - END)];
  if (!head && rails.slice(0, Math.max(0, i)).some((rail) => rail.halt)) return null;
  if (!tail && rails.slice(j).some((rail) => rail.halt)) return null;
  const before = closed || !head ? [] : rails.slice(0, i + 1);
  const after = closed || !tail ? [] : rails.slice(j);
  const kept = closed ? Array.from({ length: n - (j - i) + 1 }, (_, k) => at(j + k)) : [...before, ...after];
  const used = takenBy(kept, false, closed ? -1 : before.length);
  if (!used || [...spot.rails, ...spot.platform].some((tile) => used[tile])) return null;
  for (const tile of [...spot.rails, ...spot.platform]) used[tile] = 1;
  const map = { ground, used, end: -1, hold: 0.3, most: MOST };
  const near = [...spot.rails, ...Array.from({ length: Math.min(n, j - i + 1) }, (_, k) => at(i + k).tile)];
  fieldOf(near.map((tile) => [(tile % N) + 0.5, Math.floor(tile / N) + 0.5]), room.field, CORRIDOR);
  const halt = spot.rails.map((tile) => ({ tile, dir: spot.dir, halt: spot }));
  let into = [];
  if (head) {
    into = yield* join(map, room, { ...at(i), straight: false }, halt[0]);
    if (!into) return null;
  }
  let out = [];
  if (tail) {
    out = yield* join(map, room, { tile: spot.rails[HALT - 1], dir: spot.dir, straight: true }, at(j));
    if (!out) return null;
  }
  const next = closed ? [...halt, ...out, ...kept, ...into] : [...before, ...into, ...halt, ...out, ...after];
  return takenBy(next, closed) ? { rails: next, closed } : null;
}

/**
 * Makes a stop at this spot, with its path, or gives null.
 * @param {Uint8Array} ground with its crossings marked @param {ReturnType<typeof import('./route.js').searchRoom>} room
 * @param {Laid} laid @param {import('./stops.js').Spot} spot
 * @yields {void}
 * @returns {Generator<void, Laid|null>}
 */
export function* halted(ground, room, laid, spot) {
  for (const margin of MARGINS) {
    const next = yield* spliced(ground, room, laid, spot, margin);
    if (!next) continue;
    const taken = new Set();
    for (const rail of next.rails) if (rail.halt !== spot) taken.add(rail.tile);
    for (let k = next.closed ? 0 : 1; k < next.rails.length; k++) {
      for (const corner of clipped(next.rails[(k + next.rails.length - 1) % next.rails.length].tile, next.rails[k].dir)) taken.add(corner);
    }
    for (const { halt } of next.rails) if (halt && halt !== spot) for (const tile of halt.keep) taken.add(tile);
    if (settle(ground, spot, taken)) return next;
  }
  return null;
}
