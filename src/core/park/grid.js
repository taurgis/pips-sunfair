/** @file What is where right now, tile by tile, for finding places and ways. */
import { AREAS, GROUNDS, RIDES, THINGS, WONDERS, GIANTS } from '../../shared/catalog/index.js';
import { TILES, inIsland, tileOf } from '../../shared/iso.js';
import { hillTiles } from '../coaster/hill.js';
import { crossingPlaces, tilesOf } from '../train/way.js';
import { PIP_HOME } from '../world/index.js';
import { tallOf } from '../coaster/tall.js';
import { keepOff, sailedOn } from './boats.js';
import { railsOver, trackOfRide } from './room.js';
import { aheadOf, beside, block, lineOf, liveRides, liveThings, liveTrains, rideTiles, thingTiles } from './stays.js';
import { isNewcomer } from './newcomers.js';
import { waterNow } from './water.js';
import { standingWild } from './wild.js';

/** From this height on something hides a counter behind it. */
const TALL = 1.3;

/**
 * How far apart two lines of two rides stay: as far as two who stand one behind the other. Two rides that look south
 * are never nearer; turned, they can stand with the narrow ends of their yards to each other.
 */
const LINES = 0.375;

/** No water on the beach, nor on the rim of sand along the coast. */
const SAND = GROUNDS.indexOf('sand');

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
  /** What stands on its tile: lots, things, the rails and platforms of a train. Low rails of a coaster are not in it. */
  const built = new Uint8Array(TILES);
  const path = new Uint8Array(TILES);
  /** Before a stall nothing is put down but a path. */
  const kept = new Uint8Array(TILES);
  /** Where what is picked up stands: it may always go back there. */
  const own = new Set();
  /** The way in and the way out of every ride: nobody else's way in. */
  const doors = new Set();
  /** Where the way in of a stall meets the path: no ride puts a door there. */
  const taken = new Set();
  for (const ride of liveRides(state)) {
    const { lot, gate, out } = rideTiles(ride);
    if (ride.id === lifted) {
      for (const tile of lot) own.add(tile);
      continue;
    }
    for (const tile of lot) used[tile] = built[tile] = 1;
    doors.add(gate).add(out);
    for (const tile of ride.track?.low ?? []) used[tile] = 1;
  }
  for (const thing of liveThings(state)) {
    if (thing.id === lifted) {
      for (const tile of thingTiles(thing)) own.add(tile);
      continue;
    }
    for (const tile of thingTiles(thing)) used[tile] = built[tile] = 1;
    if (THINGS[thing.kind]?.friend) {
      kept[aheadOf(thing)] = 1;
      taken.add(thing.gate);
    }
  }
  // Nothing stands on the rails of a train or its platforms. A path may cross where the rails are straight.
  const rail = new Uint8Array(TILES);
  for (const train of liveTrains(state)) {
    if (train.id === lifted) continue;
    for (const tiles of Object.values(tilesOf(train))) for (const tile of tiles) used[tile] = built[tile] = 1;
    for (const [tile, axis] of crossingPlaces(train)) rail[tile] = axis;
  }
  for (let tile = 0; tile < TILES; tile++) if (world.road[tile] && open[world.area[tile]]) path[tile] = 1;
  for (const [tile, stay] of state.paths) if (stay.until === undefined) path[tile] = 1;
  const water = waterNow(state);

  /** Why nothing may ever come on this tile now, or null. */
  const closed = (tile) => {
    if (tile < 0 || !world.ground[tile]) return /** @type {const} */ ('sea');
    return open[world.area[tile]] ? null : /** @type {const} */ ('clouds');
  };
  const bare = (tile) => !closed(tile) && !FIXED[tile] && !used[tile] && !world.road[tile];
  const over = railsOver(state, lifted);
  let lines = null;
  let tall = null;
  let sailed = null;
  let dryPlaces = null;
  let hills = null;
  /** The tiles under the hill of a tunnel. */
  const underHills = () => (hills ??= new Set(liveRides(state).filter((ride) => ride.track?.pieces?.length && ride.id !== lifted)
    .flatMap((ride) => hillTiles(trackOfRide(ride)))));
  /** Where somebody steps in or out, and before a counter or gate: these stay dry, and no bridge over boats is here. */
  function steps() {
    const found = new Uint8Array(TILES);
    for (const ride of liveRides(state)) if (ride.id !== lifted) for (const tile of rideTiles(ride).row) if (tile >= 0) found[tile] = 1;
    for (const thing of liveThings(state)) if (thing.id !== lifted && thing.gate !== undefined) found[thing.gate] = 1;
    for (const train of liveTrains(state)) if (train.id !== lifted) for (const stop of train.stops) found[stop.gate] = 1;
    for (const tile of world.gates) found[tile] = 1;
    // Where a sleeping giant will have her line.
    for (const giant of world.giants) {
      if (!state.open.includes(giant.area) && RIDES[giant.kind]) for (const tile of rideTiles(giant).row) found[tile] = 1;
    }
    return found;
  }
  /** The tiles with something high on them, put down or grown. Looked up only when a stall asks. */
  function highOnes() {
    const found = new Set();
    for (const thing of liveThings(state)) if (thing.id !== lifted && tallOf(thing.kind) >= TALL) found.add(thing.tile);
    for (const wild of standingWild(world, state)) if (tallOf(wild.kind) >= TALL && wild.until === undefined) found.add(wild.tile);
    return found;
  }
  const linesThere = () => (lines ??= liveRides(state).filter((ride) => ride.id !== lifted).map(lineOf));
  /** Whether two boxes are so far apart, corner to corner when neither side faces the other. */
  const clear = (a, b) => {
    const [across, down] = [Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1)];
    return across * across + down * down >= LINES * LINES;
  };
  return {
    /** Whether the line of this ride would keep its distance to every line that is there. */
    spaced(ride) {
      const own = lineOf(ride);
      return linesThere().every((other) => clear(own, other));
    },
    /** May something `top` high stand on this tile, under the rails of a coaster? */
    clears: over.clears,
    /** Where the lowest rail over or beside a tile is: x, y, height, or null. */
    railAt: over.at,
    path,
    doors,
    taken,
    /** Where a path may cross rails: 1 when they run along x there, 2 along y. */
    rail,
    closed,
    /** Grass that something can stand on. */
    free: (tile) => bare(tile) && !path[tile] && !water[tile] && (!kept[tile] || own.has(tile)),
    /** Water that the child drew, also under a bridge. */
    water,
    /** Water that nobody walks over and nothing stands in: rails may run over it as over grass. */
    openWater: (tile) => water[tile] === 1 && !closed(tile) && !path[tile] && !built[tile],
    /** Water may be drawn here: over grass, under low rails and under a path, which becomes a bridge. */
    pours: (tile) => tile >= 0 && !closed(tile) && world.ground[tile] !== SAND && !FIXED[tile] && !built[tile] && !world.road[tile]
      && !kept[tile] && !(dryPlaces ??= steps())[tile] && !underHills().has(tile),
    /** The tiles that no arch or ramp may be on. */
    held: () => {
      const found = (dryPlaces ??= steps()).slice();
      for (let tile = 0; tile < TILES; tile++) if (rail[tile] || kept[tile]) found[tile] = 1;
      return found;
    },
    /** Where boats sail now. */
    sailed: () => (sailed ??= sailedOn(state, lifted)),
    /** Takes from `wet` what boats keep away from. @param {Uint8Array} wet */
    keepOff: (wet) => keepOff(wet, state, lifted),
    /** The park that this is the grid of. */
    park: { state, world },
    /** Nothing that was put down stands there. */
    empty: (tile) => !used[tile],
    /** Whether something stands on it, not counting the low rails of a coaster. */
    built: (tile) => built[tile] === 1,
    hides: (tile) => (tall ??= highOnes()).has(tile),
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

/** The kinds of ride that open with an area, its giant not among them. The coaster, boats, gifts and newcomers come later. */
export const ridesOf = (area) => Object.values(RIDES)
  .filter((spec) => spec.area === area && !spec.giant && !spec.once && !spec.boats && spec.kind !== 'coaster' && !isNewcomer(spec.kind))
  .map((spec) => spec.kind);
