/**
 * @file Which tiles of grass are free for an animal as wide as a peacock's open train: grass with nothing on it or on
 * the eight tiles round it, no path through it, and no ducks on it today.
 */
import { takenAt } from '../../core/day/passers.js';
import { worldOf } from '../../core/world/index.js';
import { N, inIsland, xyOf } from '../../shared/iso.js';

/** Things that are taller than an animal by far. */
const TALL = new Set(['tree', 'tree2', 'stonepine', 'willow', 'spruce', 'lamp', 'lantern']);

/**
 * @param {any} park the park as it is kept @param {string[]} open the areas that are open
 * @param {Set<number>} ducks tiles that the ducks use
 * @param {number} t the tick: what is put down later does not count yet
 * @returns {(tile: number) => boolean}
 */
export function freeGrass(park, open, ducks, t) {
  const world = worldOf(park.island);
  const taken = takenAt(world, park, t);
  const allowed = new Set(open);
  const room = (tile) => {
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (taken.has(tile + v * N + u)) return false;
    return true;
  };
  return (tile) => {
    const [x, y] = xyOf(tile);
    if (!inIsland(x, y) || !world.ground[tile] || world.road[tile] || park.paths.has(tile) || ducks.has(tile)) return false;
    if (world.area[tile] && !allowed.has(world.areas[world.area[tile]]?.name)) return false;
    return room(tile);
  };
}

/**
 * Whether no tree, no wild one and no ride stands before a tile, towards the child, so that it can be seen.
 * @param {any} park @returns {(tile: number) => boolean}
 */
export function inSight(park, t) {
  const world = worldOf(park.island);
  const tall = takenAt(world, { ...park, things: park.things.filter((thing) => TALL.has(thing.kind)), trains: [] }, t);
  return (tile) => [[1, 1], [2, 2], [1, 2], [2, 1], [3, 3], [2, 3], [3, 2]].every(([u, v]) => !tall.has(tile + v * N + u));
}

/** The tiles on which the ducks of this day ever are. @param {import('../../contracts.js').DayPlan} plan */
export function duckTiles(plan) {
  const tiles = new Set();
  const spot = /** @type {import('../../contracts.js').Whereabouts} */ ({});
  for (let n = 0; n < (plan.passers ?? 0); n++) {
    for (let t = 0; t <= 1200; t += 8) if (plan.passerAt?.(n, t, spot)) tiles.add(Math.floor(spot.y) * N + Math.floor(spot.x));
  }
  return tiles;
}
