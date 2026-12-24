/** @file The nearest place where something fits, and the path tiles that it needs there. A finger never has to aim. */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N, xyOf } from '../../shared/iso.js';
import { deepOf, tallOf } from '../coaster/tall.js';
import { beside, block, rideTiles } from './stays.js';
import { wayTo } from './ways.js';

/** @typedef {import('./grid.js').Grid} Grid */
/** How far from the finger a place is looked for, in tiles. */
const REACH = 5;

const OFFSETS = [];
for (let b = -REACH; b <= REACH; b++) for (let a = -REACH; a <= REACH; a++) OFFSETS.push([a, b]);
OFFSETS.sort((p, q) => p[0] * p[0] + p[1] * p[1] - (q[0] * q[0] + q[1] * q[1]));

/** The tiles of a ride's lot that are built on: all but its yard. */
export const builtOn = (kind, x, y) => block(x, y, RIDES[kind].w, deepOf(kind));

/**
 * A ride with its lot at exactly this corner. `low` are the tiles under a low track, which has to be free grass too.
 * @returns {{ x: number, y: number, gate: number, out: number, ways: number[] }|null}
 */
export function rideAt(grid, net, kind, x, y, low = []) {
  const { lot, row, gate, out } = rideTiles(kind, x, y);
  // The row is a path along the ride, and a gate is never on rails.
  if (y + RIDES[kind].h >= N || !lot.every(grid.free) || !row.every((tile) => grid.walk(tile) && !grid.rail[tile])) return null;
  // Nothing is put down into a track that goes over it; the yard in front is as low as a path.
  if (!builtOn(kind, x, y).every((tile) => grid.clears(tile, tallOf(kind)))) return null;
  const inside = new Set(lot);
  if (!low.every((tile) => inside.has(tile) || grid.free(tile))) return null;
  const barred = new Set([...lot, ...low]);
  if (row.some((tile) => barred.has(tile))) return null;
  // The row under the lot is path. When it does not touch the network, a way grows from it.
  const touches = row.some((tile) => net[tile] || beside(tile).some((next) => net[next] && !barred.has(next)));
  const way = touches ? [] : wayTo(grid, net, row, barred);
  if (!way) return null;
  const ways = [...new Set([...row, ...way])].filter((tile) => !grid.path[tile]);
  return { x, y, gate, out, ways };
}

/** The nearest lot for a ride round the point (px, py) that the finger means. */
export function rideNear(grid, net, kind, px, py) {
  const { w, h } = RIDES[kind];
  const x0 = Math.round(px - w / 2);
  const y0 = Math.round(py - h / 2);
  for (const [a, b] of OFFSETS) {
    const found = rideAt(grid, net, kind, x0 + a, y0 + b);
    if (found) return found;
  }
  return null;
}

/** A stall on this tile, facing south: free tiles for it and for who stands there, and a path beside the latter. */
function stallAt(grid, net, kind, tile) {
  const front = tile + N;
  if (!grid.free(tile) || !grid.free(front) || !grid.clears(tile, tallOf(kind))) return null;
  const around = beside(front).filter((next) => next !== tile && !grid.rail[next]);
  const joined = around.find((next) => net[next]);
  if (joined !== undefined) return { tile, front, gate: joined, ways: [] };
  const way = wayTo(grid, net, around, new Set([tile, front]));
  return way && { tile, front, gate: way[0], ways: way.filter((step) => !grid.path[step]) };
}

/** One tile: beside a path, or anywhere on grass. */
function smallAt(grid, net, kind, tile) {
  if (!grid.free(tile) || !grid.clears(tile, tallOf(kind))) return null;
  if (THINGS[kind].on !== 'beside') return { tile, ways: [] };
  const gate = beside(tile).find((next) => net[next]);
  return gate === undefined ? null : { tile, gate, ways: [] };
}

/** @returns {number[]} the tiles round the point, the one whose middle is nearest first */
function nearest(px, py, deep) {
  const [x0, y0] = [Math.floor(px), Math.floor(py - (deep - 1) / 2)];
  const list = block(x0 - REACH, y0 - REACH, 2 * REACH + 1, 2 * REACH + 1).filter((tile) => tile >= 0);
  const far = (tile) => {
    const [x, y] = xyOf(tile);
    return (x + 0.5 - px) * (x + 0.5 - px) + (y + deep / 2 - py) * (y + deep / 2 - py);
  };
  return list.sort((a, b) => far(a) - far(b) || a - b);
}

/** The nearest place for a thing round the point that the finger means. */
export function thingNear(grid, net, kind, px, py) {
  const stall = Boolean(THINGS[kind].friend);
  for (const tile of nearest(px, py, stall ? 2 : 1)) {
    const found = stall ? stallAt(grid, net, kind, tile) : smallAt(grid, net, kind, tile);
    if (found) return found;
  }
  return null;
}

/**
 * The rail that goes too low over what the finger wants to put down here, to show what is in the way.
 * @returns {{ where?: [number, number, number] }}
 */
export function hindering(grid, kind, px, py) {
  const spec = RIDES[kind];
  const tiles = spec
    ? builtOn(kind, Math.round(px - spec.w / 2), Math.round(py - spec.h / 2)).filter((tile) => tile >= 0)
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
  if (thing?.on === 'beside' && !thing.friend && nearest(px, py, 1).some(grid.free)) return 'not-beside-path';
  return 'no-room';
}
