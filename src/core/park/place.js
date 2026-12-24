/** @file The nearest place where something fits, and the path tiles that it needs there. A finger never has to aim. */
import { EAST, RIDES, THINGS, specOf, turns } from '../../shared/catalog/index.js';
import { xyOf } from '../../shared/iso.js';
import { deepOf, tallOf } from '../coaster/tall.js';
import { aheadOf, aroundOf, beside, block, frontOf, rideTiles } from './stays.js';
import { wayTo } from './ways.js';

/** @typedef {import('./grid.js').Grid} Grid */
/** How far from the finger a place is looked for, in tiles. */
const REACH = 5;

const OFFSETS = [];
for (let b = -REACH; b <= REACH; b++) for (let a = -REACH; a <= REACH; a++) OFFSETS.push([a, b]);
OFFSETS.sort((p, q) => p[0] * p[0] + p[1] * p[1] - (q[0] * q[0] + q[1] * q[1]));

/** Which way something may look: as the child asked, or, when that is left to the park, down on the screen first. */
const facesOf = (kind, face) => (!turns(kind) ? [0] : face === undefined ? [0, EAST] : [face]);
/** What a tile of new path counts for, in tiles that the finger is away, and the most that all of them count for. */
const NEW_WAY = 0.25;
const MOST_WAY = 1.5;
/** What it counts for when the path is not straight ahead, and when something that is moved has to look another way. */
const ASIDE = 0.6;
const OTHER_WAY = 0.25;

const apart = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

/**
 * The tiles of a ride's lot that are built on: all but its yard.
 * @param {{ kind: string, x: number, y: number, face?: number }} ride
 */
export function builtOn({ kind, x, y, face }) {
  return face === EAST ? block(x, y, deepOf(kind), RIDES[kind].w) : block(x, y, RIDES[kind].w, deepOf(kind));
}

/**
 * A ride with its lot at exactly this corner. `low` are the tiles under a low track, which has to be free grass too.
 * @param {0|1} [face]
 * @returns {{ x: number, y: number, face?: 0|1, gate: number, out: number, ways: number[] }|null}
 */
export function rideAt(grid, net, kind, x, y, low = [], face = 0) {
  const { lot, row, gate, out } = rideTiles({ kind, x, y, face });
  // The row is a path along the ride, and a gate is never on rails.
  if (!lot.every(grid.free) || !row.every((tile) => tile >= 0 && grid.walk(tile) && !grid.rail[tile])) return null;
  // Nothing is put down into a track that goes over it; the yard in front is as low as a path.
  if (!builtOn({ kind, x, y, face }).every((tile) => grid.clears(tile, tallOf(kind)))) return null;
  const inside = new Set(lot);
  if (!low.every((tile) => inside.has(tile) || grid.free(tile))) return null;
  const barred = new Set([...lot, ...low]);
  if (row.some((tile) => barred.has(tile))) return null;
  // The row in front of the lot is path. When it does not touch the network, a way grows from it.
  const touches = row.some((tile) => net[tile] || beside(tile).some((next) => net[next] && !barred.has(next)));
  const way = touches ? [] : wayTo(grid, net, row, barred);
  if (!way) return null;
  const ways = [...new Set([...row, ...way])].filter((tile) => !grid.path[tile]);
  return { x, y, ...(face ? { face } : {}), gate, out, ways };
}

/**
 * The best of some places: near the finger, and at a path that is there already. Every try has its distance, and `find` gives the
 * place with what it counts for besides. The nearest are tried first, so most need no look.
 * @template T
 * @param {{ far: number, find: () => (T & { ways: number[], worse?: number })|null }[]} tries
 * @returns {T|null}
 */
function best(tries) {
  let found = null;
  let least = Infinity;
  for (const { far, find } of tries.sort((a, b) => a.far - b.far)) {
    if (far >= least) break;
    const place = find();
    if (!place) continue;
    const { worse = 0, ...rest } = place;
    const count = far + worse + Math.min(MOST_WAY, rest.ways.length * NEW_WAY);
    if (count < least) [found, least] = [/** @type {T} */ (/** @type {unknown} */ (rest)), count];
  }
  return found;
}

/**
 * The best lot for a ride round the point (px, py) that the finger means.
 * @param {0|1} [face] the way it has to look; without it the park finds that too @param {0|1} [now] the way it looked before
 */
export function rideNear(grid, net, kind, px, py, face, now) {
  const tries = facesOf(kind, face).flatMap((way) => {
    const { w, h } = specOf({ kind, face: way });
    const [x0, y0] = [Math.round(px - w / 2), Math.round(py - h / 2)];
    const other = now === undefined || now === way ? 0 : OTHER_WAY;
    return OFFSETS.map(([a, b]) => ({
      far: apart(x0 + a + w / 2 - px, y0 + b + h / 2 - py) + other,
      find: () => rideAt(grid, net, kind, x0 + a, y0 + b, [], way),
    }));
  });
  return best(tries);
}

/** A stall on this tile: free tiles for it and for who stands before it, and a path beside the latter. */
function stallAt(grid, net, kind, tile, face) {
  const front = frontOf(tile, face);
  if (!grid.free(tile) || !grid.free(front) || !grid.clears(tile, tallOf(kind))) return null;
  const around = aroundOf(tile, face).filter((next) => !grid.rail[next]);
  const joined = around.find((next) => net[next]);
  const looks = face ? { face } : {};
  const ahead = aheadOf({ tile, face });
  if (!grid.empty(ahead)) return null;
  if (joined !== undefined) return { tile, ...looks, front, gate: joined, ways: [], worse: joined === ahead ? 0 : ASIDE };
  const way = wayTo(grid, net, around, new Set([tile, front]));
  return way && { tile, ...looks, front, gate: way[0], ways: way.filter((step) => !grid.path[step]), worse: way[0] === ahead ? 0 : ASIDE };
}

/** One tile: beside a path, or anywhere on grass. */
function smallAt(grid, net, kind, tile) {
  if (!grid.free(tile) || !grid.clears(tile, tallOf(kind))) return null;
  if (THINGS[kind].on !== 'beside') return { tile, ways: [] };
  const gate = beside(tile).find((next) => net[next]);
  return gate === undefined ? null : { tile, gate, ways: [] };
}

/** The tiles round a point, each with how far the middle of what stands there is from it, the nearest first. */
function nearest(px, py, across = 1, down = 1) {
  const [x0, y0] = [Math.floor(px - (across - 1) / 2), Math.floor(py - (down - 1) / 2)];
  const list = block(x0 - REACH, y0 - REACH, 2 * REACH + 1, 2 * REACH + 1).filter((tile) => tile >= 0);
  return list.map((tile) => {
    const [x, y] = xyOf(tile);
    return { tile, far: apart(x + across / 2 - px, y + down / 2 - py) };
  }).sort((a, b) => a.far - b.far || a.tile - b.tile);
}

/** The best place for a thing round the point that the finger means; `face` and `now` as for a ride. */
export function thingNear(grid, net, kind, px, py, face, now) {
  if (!THINGS[kind].friend) {
    for (const { tile } of nearest(px, py)) {
      const found = smallAt(grid, net, kind, tile);
      if (found) return found;
    }
    return null;
  }
  return best(facesOf(kind, face).flatMap((way) => {
    const other = now === undefined || now === way ? 0 : OTHER_WAY;
    return nearest(px, py, way ? 2 : 1, way ? 1 : 2).map(({ tile, far }) => ({ far: far + other, find: () => stallAt(grid, net, kind, tile, way) }));
  }));
}

/**
 * The rail that goes too low over what the finger wants to put down here, to show what is in the way.
 * @returns {{ where?: [number, number, number] }}
 */
export function hindering(grid, kind, px, py) {
  const spec = RIDES[kind];
  const tiles = spec
    ? builtOn({ kind, x: Math.round(px - spec.w / 2), y: Math.round(py - spec.h / 2) }).filter((tile) => tile >= 0)
    : [grid.under(px, py)].filter((tile) => tile >= 0);
  const low = tiles.find((tile) => !grid.clears(tile, tallOf(kind)));
  const where = low === undefined ? null : grid.railAt(low);
  return where ? { where } : {};
}

/**
 * Why nothing fits round this point.
 * @returns {import('../../contracts.js').Refusal}
 */
export function whyNot(grid, kind, px, py) {
  const tile = grid.under(px, py);
  const closed = grid.closed(tile);
  if (closed) return closed;
  const thing = THINGS[kind];
  if (thing?.on === 'beside' && !thing.friend && nearest(px, py).some(({ tile: near }) => grid.free(near))) return 'not-beside-path';
  return 'no-room';
}
