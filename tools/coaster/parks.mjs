/**
 * Parks to draw coasters on, built with the rules of the game itself: the free island, on which the meadow and
 * the garden are open, empty or filled by asking for rides, stalls and small things at places that a seed gives.
 */
import { createPark } from '../../src/core/park/index.js';
import { newState } from '../../src/core/park/state.js';
import { gridOf } from '../../src/core/park/grid.js';
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { N, xyOf } from '../../src/shared/iso.js';

export function randomFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The tiles of a park on which something may come at all. */
export function openTiles(park) {
  const grid = gridOf(park.state, park.world);
  return Array.from({ length: N * N }, (_, tile) => tile).filter((tile) => !grid.closed(tile)).map(xyOf);
}

const RIDE_KINDS = Object.keys(RIDES).filter((kind) => !RIDES[kind].giant && kind !== 'coaster' && !RIDES[kind].once);
const THING_KINDS = Object.keys(THINGS);

/**
 * @param {number} seed
 * @param {number} rides how many rides are asked for, and fit
 * @param {number} things how many stalls and small things
 */
export function makePark(seed, rides = 0, things = 0) {
  const park = createPark(newState('free'));
  if (!rides && !things) return park;
  const rnd = randomFrom(seed * 31 + 7);
  const tiles = openTiles(park);
  const spot = () => tiles[Math.floor(rnd() * tiles.length)];
  const put = (most, kinds, what) => {
    for (let made = 0, tries = 0; made < most && tries < most * 4; tries++) {
      const [x, y] = spot();
      if (park.ask({ do: what, kind: kinds[Math.floor(rnd() * kinds.length)], x: x + 0.5, y: y + 0.5 }, 0).ok) made++;
    }
  };
  put(rides, RIDE_KINDS, 'ride');
  put(things, THING_KINDS, 'thing');
  return park;
}

/** How full a park is, in the order in which the report names them. */
export const FILLS = [
  { name: 'empty', rides: 0, things: 0 },
  { name: 'half full', rides: 6, things: 30 },
  { name: 'full', rides: 12, things: 60 },
  { name: 'stuffed', rides: 40, things: 200 },
];
