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
  /** How many things that have gone still cover a tile: it is no path until the last one has left it. */
  const covered = new Uint8Array(TILES);
  /** tile → the tick from which it is a path after all. */
  const late = new Map();
  let version = 0;
  return {
    /** Will this tile be a path from tick t on? */
    comes: (tile, t) => (stretches.get(tile) ?? []).some(([from]) => from >= t),
    cover(tiles) {
      for (const tile of tiles) covered[tile]++;
      version++;
    },
    free(tiles, t) {
      for (const tile of tiles) if (--covered[tile] === 0) late.set(tile, t);
      version++;
    },
    late: () => [...late],
    open(tile, t) {
      if (covered[tile]) return false;
      if (always[tile]) return true;
      const list = stretches.get(tile);
      if (!list) return false;
      for (const [from, to] of list) if (t >= from && (t < to || to >= T)) return true;
      return false;
    },
    /** Changes when the paths do. */
    era: (t) => eraAt[t < LAST ? t : LAST - 1] + version * LAST,
    /** The tiles that stop being a path, with the tick. */
    removals: () => input.paths.filter(([tile, , until]) => until < T && !always[tile]).map(([tile, , until]) => [tile, until]),
  };
}
