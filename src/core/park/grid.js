/** @file What is where right now, tile by tile, for finding places and ways. */
import { AREAS, RIDES, THINGS, WONDERS, GIANTS } from '../../shared/catalog/index.js';
import { TILES, inIsland, tileOf } from '../../shared/iso.js';
import { crossingPlaces, tilesOf } from '../train/way.js';
import { PIP_HOME } from '../world/index.js';
import { railsOver } from './room.js';
import { aheadOf, beside, block, liveRides, liveThings, liveTrains, rideTiles, thingTiles } from './stays.js';

/** Where the wonders stand, where the giants lie and where Pip waits: nothing else comes there, ever. */
const FIXED = new Uint8Array(TILES);
for (const { lot: [x0, y0, x1, y1] } of WONDERS) for (const tile of block(x0, y0, x1 - x0, y1 - y0)) FIXED[tile] = 1;
for (const giant of GIANTS) for (const tile of block(giant.x, giant.y, giant.w, giant.h)) FIXED[tile] = 1;
FIXED[PIP_HOME] = 1;

/**
 * @param {import('../../contracts.js').ParkState} state
 * @param {import('../../contracts.js').World} world
 * @param {number} [lifted] the number of a ride, thing or train that is picked up, and so is not there
 */
export function gridOf(state, world, lifted) {
  const open = AREAS.map((area) => state.open.includes(area.name));
  const used = new Uint8Array(TILES);
  const path = new Uint8Array(TILES);
  /** Before a stall nothing is put down but a path. */
  const kept = new Uint8Array(TILES);
  for (const ride of liveRides(state)) {
    if (ride.id === lifted) continue;
    for (const tile of rideTiles(ride).lot) used[tile] = 1;
    for (const tile of ride.track?.low ?? []) used[tile] = 1;
  }
  for (const thing of liveThings(state)) {
    if (thing.id !== lifted && THINGS[thing.kind].friend) kept[aheadOf(thing)] = 1;
    if (thing.id !== lifted) for (const tile of thingTiles(thing)) used[tile] = 1;
  }
  // Nothing stands on the rails of a train or its platforms. A path may cross where the rails are straight.
  const rail = new Uint8Array(TILES);
  for (const train of liveTrains(state)) {
    if (train.id === lifted) continue;
    for (const tiles of Object.values(tilesOf(train))) for (const tile of tiles) used[tile] = 1;
    for (const [tile, axis] of crossingPlaces(train)) rail[tile] = axis;
  }
  for (let tile = 0; tile < TILES; tile++) if (world.road[tile] && open[world.area[tile]]) path[tile] = 1;
  for (const [tile, stay] of state.paths) if (stay.until === undefined) path[tile] = 1;

  /** Why nothing may ever come on this tile now, or null. */
  const closed = (tile) => {
    if (tile < 0 || !world.ground[tile]) return /** @type {const} */ ('sea');
    return open[world.area[tile]] ? null : /** @type {const} */ ('clouds');
  };
  const bare = (tile) => !closed(tile) && !FIXED[tile] && !used[tile] && !world.road[tile];
  const over = railsOver(state, lifted);
  return {
    /** May something `top` high stand on this tile, under the rails of a coaster? */
    clears: over.clears,
    /** Where the lowest rail over or beside a tile is: x, y, height, or null. */
    railAt: over.at,
    path,
    /** Where a path may cross rails: 1 when they run along x there, 2 along y. */
    rail,
    closed,
    /** Grass that something can stand on. */
    free: (tile) => bare(tile) && !path[tile] && !kept[tile],
    /** Nothing stands there: a path may be, or the sea. */
    empty: (tile) => !used[tile],
    /** A path is there, or can be laid. */
    walk: (tile) => tile >= 0 && (path[tile] === 1 || bare(tile) || (rail[tile] > 0 && !closed(tile))),
    /** A path may go from one tile to the next: over rails only straight across. */
    pass(a, b) {
      const along = Math.abs(a - b) === 1 ? 1 : 2;
      return rail[a] !== along && rail[b] !== along;
    },
    /** @returns {Uint8Array} the path tiles that lead to the gate of the park */
    network() {
      const net = new Uint8Array(TILES);
      const line = world.gates.filter((tile) => path[tile]);
      for (const tile of line) net[tile] = 1;
      for (let i = 0; i < line.length; i++) {
        for (const next of beside(line[i])) {
          if (path[next] && !net[next]) {
            net[next] = 1;
            line.push(next);
          }
        }
      }
      return net;
    },
    /** The tile under a point, or -1 off the island. */
    under: (x, y) => (inIsland(x, y) ? tileOf(x, y) : -1),
  };
}

/** @typedef {ReturnType<typeof gridOf>} Grid */

/** The kinds of ride that open with an area, its giant not among them. The coaster and the gifts come on their own day. */
export const ridesOf = (area) => Object.values(RIDES)
  .filter((spec) => spec.area === area && !spec.giant && !spec.once && spec.kind !== 'coaster').map((spec) => spec.kind);
