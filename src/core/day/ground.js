/**
 * @file Where one can walk, and from when to when. A tile can be a path for several stretches of a day.
 * Whoever decides at tick t asks about tick t: a path that goes later is still there then.
 */
import { TILES } from '../../shared/iso.js';
import { LAST, T } from './constants.js';

/**
 * @param {import('../../contracts.js').DayInput} input
 * @param {import('../../contracts.js').World} world
 */
export function createGround(input, world) {
  const open = new Set(input.open);
  const always = new Uint8Array(TILES);
  for (let tile = 0; tile < TILES; tile++) {
    if (world.road[tile] && (!world.area || open.has(world.areas[world.area[tile]]?.name))) always[tile] = 1;
  }
  /** tile → the stretches [from, to) in which it is a path. */
  const stretches = new Map();
  const turns = new Set();
  for (const [tile, opens, until] of input.paths) {
    const list = stretches.get(tile);
    if (list) list.push([opens, until]);
    else stretches.set(tile, [[opens, until]]);
    if (opens > 0) turns.add(opens);
    if (until < T) turns.add(until);
  }
  const edges = [...turns].sort((a, b) => a - b);
  const eraAt = new Uint16Array(LAST);
  for (let t = 0, e = 0; t < LAST; t++) {
    while (e < edges.length && edges[e] <= t) e++;
    eraAt[t] = e;
  }
  return {
    open(tile, t) {
      if (always[tile]) return true;
      const list = stretches.get(tile);
      if (!list) return false;
      for (const [from, to] of list) if (t >= from && (t < to || to >= T)) return true;
      return false;
    },
    era: (t) => eraAt[t < LAST ? t : LAST - 1],
    /** The tiles that stop being a path, with the tick. */
    removals: () => input.paths.filter(([tile, , until]) => until < T && !always[tile]).map(([tile, , until]) => [tile, until]),
  };
}
