/**
 * @file The last thing tried where the park is so full that no stops can be made in rails along the line: two stops
 * near the line, and rails from the one to the other. The train goes to and fro between them.
 */
import { TILES } from '../../shared/iso.js';
import { HALT } from './constants.js';
import { leg } from './leg.js';
import { WIDE } from './route.js';
import { allSpots, settle } from './stops.js';
import { clipped } from './way.js';

/** So far from the line may such a stop be, whichever way it points. */
const ANYWHERE = { reach: 8, fit: 0 };
/** The best places are put two by two: so many for each few tiles of the line, and so many pairs are tried. */
const EACH = 2;
const FEW = 3;
const PAIRS = 24;

/** The pairs of places that lie far enough apart along the line, the cheapest first. */
function pairs(spots) {
  // Some from all along the line, not only where the best ones crowd together.
  const at = new Map();
  const best = spots.filter((spot) => {
    const piece = Math.floor(spot.s / FEW);
    at.set(piece, (at.get(piece) ?? 0) + 1);
    return at.get(piece) <= EACH;
  });
  const out = [];
  for (const a of best) {
    for (const b of best) {
      if (b.s - a.s >= HALT + 2) out.push({ a, b, cost: a.cost + b.cost + (a.off + b.off) * 2 - (b.s - a.s) * 0.6 });
    }
  }
  return out.sort((p, q) => p.cost - q.cost).slice(0, PAIRS);
}

/**
 * @param {Uint8Array} ground with its crossings marked @param {ReturnType<import('./route.js').searchRoom>} room
 * @param {[number, number][]} points the line @param {number[]} gates of the rides
 * @yields {void}
 * @returns {Generator<void, { laid: import('./halts.js').Laid, stops: import('./stops.js').Spot[] }|null>}
 */
export function* shuttle(ground, room, points, gates) {
  const spots = yield* allSpots(ground, points, false, gates, ANYWHERE);
  const map = { ground, used: new Uint8Array(TILES), end: -1 };
  for (const { a, b } of pairs(spots)) {
    yield;
    const own = [...a.rails, ...a.platform];
    if ([...b.rails, ...b.platform].some((tile) => own.includes(tile))) continue;
    map.used.fill(0);
    for (const tile of [...own, ...b.rails, ...b.platform]) map.used[tile] = 1;
    const from = { tile: a.rails[HALT - 1], dir: a.dir, straight: true };
    const steps = yield* leg(map, room, points.slice(a.s, b.s + 1), from, { tile: b.rails[0], dir: b.dir }, WIDE);
    if (!steps) continue;
    // The paths to the platforms come last, so that they never lie in the way of the rails.
    const taken = new Set([...a.rails, ...b.rails, ...a.platform, ...b.platform]);
    for (const [before, dir, tile] of steps) for (const at of [tile, ...clipped(before, dir)]) taken.add(at);
    const others = (spot) => new Set([...taken].filter((tile) => !spot.rails.includes(tile) && !spot.platform.includes(tile)));
    if (!settle(ground, a, others(a)) || !settle(ground, b, new Set([...others(b), ...a.keep]))) continue;
    const halt = (spot) => spot.rails.map((tile) => ({ tile, dir: spot.dir, halt: spot }));
    const between = steps.map(([, dir, tile]) => ({ tile, dir, halt: null }));
    return { laid: { rails: [...halt(a), ...between, ...halt(b)], closed: false }, stops: [a, b] };
  }
  return null;
}
