/**
 * @file The park as the track planner needs it: what stands where and how high, where people walk, where a
 * station may come, and what grows that makes way for the rails.
 */
import { RIDES, THINGS, WONDERS } from '../../shared/catalog/index.js';
import { N, inIsland, tileOf, xyOf } from '../../shared/iso.js';
import { gridOf } from '../park/grid.js';
import { rideAt } from '../park/place.js';
import { liveRides, liveThings, liveTrains } from '../park/stays.js';
import { standingWild } from '../park/wild.js';
import { UNDER } from '../train/constants.js';
import { tilesOf } from '../train/way.js';
import { PIP_HOME } from '../world/index.js';
import { BELOW, SIDE, STATION_HIGH } from './rules.js';
import { unpack } from './curve.js';

/** How high things are, in tiles; what is not named is low. The rides say it themselves (`tall`). */
const THING_HIGH = {
  icecream: 1.5, drinks: 1.5, chips: 1.5, parasol: 1.4, lamp: 1.3, flag: 1.8, tree: 1.8, tree2: 2.4, pink: 1.8,
  shelter: 1.2, toilet: 1.5, sun: 0.7,
};
const WILD_HIGH = { tree: 1.8, tree2: 2.4, pink: 1.8, pine: 2.2, snowpine: 2.2, palm: 2.4, parasol: 1.4, cactus: 1.2, snowman: 1, castle: 0.8 };
const WIDE = { tree: 0.13, tree2: 0.13, pink: 0.13, pine: 0.72, snowpine: 0.72, palm: 0.18, parasol: 0.57, snowman: 0.33 };
const WONDER_HIGH = { gate: 3, fountain: 1.6, lighthouse: 5, bigtree: 6, arch: 3.5, mountain: 12 };
const LOW_THING = 0.6;
const PIPS_HEAD = 1.2; // where Pip lives: no post and no low rail, a high piece may go over
const RIDE_HIGH = 2.5;
const GIANT_HIGH = 5;

const box = (x0, y0, x1, y1, top) => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2, top });

/** The structure of a ride: its lot without the yard in front. */
function rideSolid(ride) {
  const spec = RIDES[ride.kind];
  const deep = Math.min(spec.h, Math.floor(spec.front + 0.1) + (spec.kind === 'coaster' ? 1 : 0));
  const top = spec.kind === 'coaster' ? STATION_HIGH : spec.tall ?? (spec.giant ? GIANT_HIGH : RIDE_HIGH);
  return box(ride.x, ride.y, ride.x + spec.w, ride.y + deep, top);
}

/** The rails of another coaster: nothing passes under them, and whatever goes over keeps the distance. */
function railSolids(track) {
  const { n, x, y, h } = unpack(track.points);
  const out = [];
  for (let i = 0; i < n; i += 2) out.push(box(x[i] - 0.3, y[i] - 0.3, x[i] + 0.3, y[i] + 0.3, h[i] + 1.1));
  return out;
}

function solidsOf(state, world) {
  const [px, py] = xyOf(PIP_HOME);
  const solid = [box(px, py, px + 1, py + 1, PIPS_HEAD)];
  for (const ride of liveRides(state)) {
    if (!RIDES[ride.kind]) continue;
    solid.push(rideSolid(ride));
    if (ride.track) solid.push(...railSolids(ride.track));
  }
  for (const thing of liveThings(state)) {
    if (!THINGS[thing.kind]) continue;
    const [x, y] = xyOf(thing.tile);
    const half = THINGS[thing.kind].friend ? 0.5 : 0.25;
    solid.push(box(x + 0.5 - half, y + 0.5 - half, x + 0.5 + half, y + 0.5 + half, THING_HIGH[thing.kind] ?? LOW_THING));
  }
  // Over the rails of a train and its platforms a coaster goes high, and no post stands on them.
  for (const tile of liveTrains(state).flatMap((train) => Object.values(tilesOf(train)).flat())) {
    const [x, y] = xyOf(tile);
    solid.push(box(x, y, x + 1, y + 1, UNDER - BELOW));
  }
  for (const { kind, lot: [x0, y0, x1, y1] } of WONDERS) solid.push(box(x0, y0, x1, y1, WONDER_HIGH[kind] ?? GIANT_HIGH));
  for (const giant of world.giants) {
    const top = RIDES[giant.kind]?.tall ?? GIANT_HIGH;
    const spec = RIDES[giant.kind];
    if (!liveRides(state).some((ride) => ride.kind === giant.kind)) solid.push(box(giant.x, giant.y, giant.x + (spec?.w ?? 5), giant.y + (spec?.h ?? 6), top));
  }
  return solid;
}

/**
 * @param {import('../../contracts.js').Park} park
 * @returns {import('../../contracts.js').TrackSite}
 */
export function siteOf({ state, world }) {
  const grid = gridOf(state, world);
  let net = null;
  const lots = new Map();
  const at = (tx, ty, low) => {
    if (!inIsland(tx, ty) || !inIsland(tx + 3, ty + 3)) return false;
    net ??= grid.network();
    return rideAt(grid, net, 'coaster', tx, ty, low) !== null;
  };
  const wild = standingWild(world, state).map((grows) => ({
    x: grows.x, y: grows.y, tile: grows.tile,
    reach: (WIDE[grows.kind] ?? 0.53) + SIDE,
    top: WILD_HIGH[grows.kind] ?? LOW_THING,
  }));
  return {
    solid: solidsOf(state, world),
    open: (tx, ty) => inIsland(tx, ty) && !grid.closed(tileOf(tx, ty)),
    walk: (tx, ty) => inIsland(tx, ty) && !grid.closed(tileOf(tx, ty)) && !grid.free(tileOf(tx, ty)),
    lot(tx, ty) {
      const key = ty * N + tx;
      if (!lots.has(key)) lots.set(key, at(tx, ty, []));
      return lots.get(key);
    },
    fits: at,
    wild,
  };
}
