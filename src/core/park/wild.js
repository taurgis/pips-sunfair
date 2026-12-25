/**
 * @file What grows by itself and still stands there. It makes way for what is built, and keeps off the paths and
 * the yards, so that nobody walks through a tree. For the picture of the land, and for the shade of the day.
 */
import { RIDES, THINGS, WILD } from '../../shared/catalog/index.js';
import { inIsland, tileOf, xyOf } from '../../shared/iso.js';
import { crownInRails } from '../coaster/crowns.js';
import { tilesOf } from '../train/way.js';
import { rideTiles, thingTiles, yardTiles } from './stays.js';
import { waterFrom } from './water.js';

/**
 * @param {import('../../contracts.js').World} world
 * @param {{ rides: import('../../contracts.js').Ride[], things: import('../../contracts.js').Thing[], paths: any, water?: any,
 *   trains?: import('../../contracts.js').Train[] }} park
 *   a `ParkState` or a `DayInput`
 * @returns {{ kind: string, x: number, y: number, tile: number, until?: number }[]} `until`: the tick at which it makes way
 */
export function standingWild(world, park) {
  const covered = new Map();
  const cover = (tile, at) => covered.set(tile, Math.min(at, covered.get(tile) ?? Infinity));
  const busy = new Set();
  for (const ride of park.rides) {
    if (!RIDES[ride.kind]) continue;
    for (const tile of [...rideTiles(ride).lot, ...(ride.track?.low ?? [])]) cover(tile, ride.opens);
    for (const tile of yardTiles(ride)) busy.add(tile);
  }
  for (const thing of park.things) {
    if (!THINGS[thing.kind]) continue;
    for (const tile of thingTiles(thing)) cover(tile, thing.opens);
    if (thing.front !== undefined) busy.add(thing.front);
    /* Two sit on a bench and Pip stands at a bin: nothing reaches over them either. */
    if (thing.kind === 'bench' || thing.kind === 'bin') busy.add(thing.tile);
  }
  // Nothing grows on the rails of a train or its platforms, or reaches over them.
  for (const train of park.trains ?? []) {
    for (const tiles of Object.values(tilesOf(train))) {
      for (const tile of tiles) {
        cover(tile, train.opens);
        busy.add(tile);
      }
    }
  }
  // In a `DayInput` a path is a triple for each stretch, in a state a map with the earlier stretches beside.
  const paths = Array.isArray(park.paths) ? park.paths
    : [...park.paths].map(([tile, stay]) => [tile, stay.before?.[0]?.[0] ?? stay.opens]);
  for (const [tile, from] of paths) {
    cover(tile, from);
    busy.add(tile);
  }
  // Nothing grows in water. A `DayInput` says from when each tile has been wet, a state has the stretches.
  for (const [tile, from] of Array.isArray(park.water) ? park.water : waterFrom(park.water)) {
    cover(tile, from);
    busy.add(tile);
  }
  for (let tile = 0; tile < world.road.length; tile++) if (world.road[tile]) busy.add(tile);

  const coasters = park.rides.filter((ride) => RIDES[ride.kind] && ride.track);
  const standing = [];
  for (const [tile, wild] of world.wild) {
    let until = covered.get(tile);
    if (until === 0) continue;
    const spot = aside(wild, tile, busy);
    if (!spot) continue;
    // A crown that would reach into the cars of a coaster makes way too, without taking its tile.
    for (const ride of coasters) {
      if (!(until <= ride.opens) && crownInRails(ride.track, wild.kind, spot[0], spot[1])) until = ride.opens;
    }
    if (until !== 0) standing.push({ kind: wild.kind, x: spot[0], y: spot[1], tile, ...(until === undefined ? {} : { until }) });
  }
  return standing;
}

/** Where on its tile it stands so that it reaches over no path or yard, or null when it does not fit. */
function aside(wild, tile, busy) {
  const [tx, ty] = xyOf(tile);
  const radius = WILD[wild.kind].wide + 0.1;
  const taken = (a, b) => inIsland(tx + a, ty + b) && busy.has(tileOf(tx + a, ty + b));
  const x0 = taken(-1, 0) ? tx + radius : -1;
  const x1 = taken(1, 0) ? tx + 1 - radius : 1e9;
  const y0 = taken(0, -1) ? ty + radius : -1;
  const y1 = taken(0, 1) ? ty + 1 - radius : 1e9;
  if (x0 > x1 || y0 > y1) return null;
  let x = Math.min(x1, Math.max(x0, wild.x));
  let y = Math.min(y1, Math.max(y0, wild.y));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (!taken(a, b)) continue;
    const cx = tx + (a > 0 ? 1 : 0);
    const cy = ty + (b > 0 ? 1 : 0);
    const far = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
    if (far < radius) {
      x -= a * (radius - far) * 0.75;
      y -= b * (radius - far) * 0.75;
    }
  }
  return x < x0 || x > x1 || y < y0 || y > y1 ? null : [x, y];
}
