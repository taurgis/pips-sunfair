/** @file What lies near what, for the wishes: the same answer for who steers and for who checks. */
import { RIDES, WILD, turnSize } from '../../shared/catalog/index.js';
import { N } from '../../shared/iso.js';
import { treesOf } from '../day/around.js';
import { worldOf } from '../world/index.js';

/** So near (tiles) a bench sees the carousel, a lamp lights the wheel, the sea is seen, a tree and a pond are near a bench. */
const SEEN = 3;
const LIT = 3;
const SEA = 6;
const UNDER = 2;
const POND = 4;

const TREES = new Set(['tree', 'tree2', 'willow', 'spruce', 'pine', 'stonepine', 'palm']);
const LAMPS = new Set(['lamp', 'lantern', 'lights']);

const there = (stay, t) => t >= stay.opens && t < (stay.until ?? 1200);

/** How far a tile is from a box of tiles, in tiles, the longer way of the two. 0 is inside it. */
const gap = (x, y, box) => Math.max(0, box.x - x, x - (box.x + box.w - 1), box.y - y, y - (box.y + box.h - 1));

const lotOf = (ride) => {
  const [w, h] = turnSize(RIDES[ride.kind]?.w ?? 1, RIDES[ride.kind]?.h ?? 1, ride.face);
  return { x: ride.x, y: ride.y, w, h };
};
const tileOfThing = (thing) => [thing.tile % N, Math.floor(thing.tile / N)];

export const benchByRide = (bench, ride) => bench.kind === 'bench' && gap(...tileOfThing(bench), lotOf(ride)) <= SEEN;

export function nearSea(world, ride) {
  const box = lotOf(ride);
  for (let y = Math.max(0, box.y - SEA); y < Math.min(N, box.y + box.h + SEA); y++) {
    for (let x = Math.max(0, box.x - SEA); x < Math.min(N, box.x + box.w + SEA); x++) if (!world.ground[y * N + x]) return true;
  }
  return false;
}

/** How many lamps stand by this ride at tick t. */
export const lampsAt = (input, ride, t) => input.things
  .filter((thing) => LAMPS.has(thing.kind) && there(thing, t) && gap(...tileOfThing(thing), lotOf(ride)) <= LIT).length;

export function hasTreeAndPond(input, bench, t) {
  if (bench.kind !== 'bench') return false;
  const [x, y] = tileOfThing(bench);
  const near = (thing, far) => there(thing, t) && Math.max(Math.abs((thing.tile % N) - x), Math.abs(Math.floor(thing.tile / N) - y)) <= far;
  const tree = input.things.some((thing) => TREES.has(thing.kind) && near(thing, UNDER))
    || treesOf(input, worldOf(input.island)).some((grown) => WILD[grown.kind].shade && t < grown.until
      && Math.max(Math.abs(Math.floor(grown.x) - x), Math.abs(Math.floor(grown.y) - y)) <= UNDER);
  return tree && (input.things.some((thing) => thing.kind === 'pond' && near(thing, POND))
    || input.rides.some((ride) => ride.kind === 'swan-pond' && there(ride, t) && gap(x, y, lotOf(ride)) <= POND));
}

/** Nothing above a bench in the evening: from it the whole sky is seen. */
export const openSky = (around, bench) => !around.shaded((bench.tile % N) + 0.5, Math.floor(bench.tile / N) + 0.5, 1150);
