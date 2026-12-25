/** @file The asks `water` and `dry`: water where the finger draws, and grass again. */
import { fromPoints } from '../coaster/track.js';
import { makeField } from '../coaster/field.js';
import { siteOf } from '../coaster/site.js';
import { supportsOf } from '../coaster/supports.js';
import { N, TILES, tileOf } from '../../shared/iso.js';
import { no } from './build.js';
import { gridOf } from './grid.js';
import { trackOfRide } from './room.js';
import { liveRides } from './stays.js';
import { drain, insideOf, lakeOf, pour, waterNow } from './water.js';

const done = (more = {}) => ({ ok: /** @type {const} */ (true), made: /** @type {number[]} */ ([]), ways: /** @type {number[]} */ ([]), ...more });
const tilesOfAsk = (tiles) => [...new Set(tiles)].filter((tile) => Number.isInteger(tile) && tile >= 0 && tile < TILES);

/**
 * The tiles where a coaster stands on a foot near these tiles: they stay dry. Posts are worked out as the picture does,
 * only for a coaster whose rails come near.
 */
function feetNear(draft, world, tiles) {
  const feet = new Set();
  const coasters = liveRides(draft).filter((ride) => ride.track);
  if (!coasters.length) return feet;
  const near = new Set();
  for (const ride of coasters) {
    for (const [tile] of trackOfRide(ride).room) {
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) near.add(tile + b * N + a);
    }
  }
  if (!tiles.some((tile) => near.has(tile))) return feet;
  for (const ride of coasters) for (const tile of feetOf(draft, world, ride)) feet.add(tile);
  return feet;
}

/** The tiles where one coaster stands on a foot. */
function feetOf(draft, world, ride) {
  const track = ride.track.pieces?.length ? fromPoints(ride.track) : trackOfRide(ride);
  const others = { ...draft, rides: draft.rides.filter((other) => other !== ride) };
  const ground = makeField(siteOf(/** @type {any} */ ({ state: others, world })));
  ground.setHome(track.station);
  return supportsOf(track, ground).flatMap((post) => post.feet.map(([x, y]) => tileOf(Math.floor(x), Math.floor(y))));
}

/** Whether there is water within two tiles of this one to both sides, along x or along y. */
function ringed(wet, tile) {
  return [1, N].some((step) => [-1, 1].every((side) => wet[tile + side * step] || wet[tile + 2 * side * step]));
}

/**
 * The patches of grass that the feet of a coaster left in water that was drawn round them: they go when its rails come
 * down there to splash.
 */
export function gapsUnder(draft, world, ride) {
  if (!draft.water?.size) return [];
  const wet = waterNow(draft);
  const grid = gridOf(draft, world);
  return [...new Set(feetOf(draft, world, ride))].filter((tile) => !wet[tile] && grid.pours(tile) && ringed(wet, tile));
}

/**
 * Water under the line of a finger. A line that comes round is a lake: what is inside fills too, but for what stands
 * there. What grows makes way, and a path that is there becomes a bridge.
 */
export function water({ draft, world }, { tiles }, at) {
  const grid = gridOf(draft, world);
  const wanted = tilesOfAsk(tiles);
  const wet = waterNow(draft);
  const inside = insideOf(wanted, (tile) => wet[tile] === 1);
  const all = [...wanted, ...lakeOf(inside.filter((tile) => grid.pours(tile)))];
  const feet = feetNear(draft, world, all);
  const fresh = all.filter((tile) => !wet[tile] && grid.pours(tile) && !feet.has(tile));
  if (!fresh.length) return wanted.some((tile) => wet[tile]) ? done({ same: true }) : no(grid.closed(wanted[0] ?? -1) ?? 'no-room');
  pour(draft, fresh, at);
  return done({ wet: fresh });
}

/**
 * Grass again where the finger goes. A line on the water that comes round makes its inside dry too; one that goes round the
 * shore takes only what lies under it.
 */
export function dry({ draft }, { tiles }, at) {
  const wet = waterNow(draft);
  const wanted = tilesOfAsk(tiles);
  const all = [...wanted];
  if (wanted.length && wanted.every((tile) => wet[tile])) all.push(...lakeOf(insideOf(wanted).filter((tile) => wet[tile])));
  const gone = all.filter((tile) => wet[tile]);
  if (!gone.length) return no('no-room');
  drain(draft, gone, at);
  return done({ wet: gone });
}
