/** @file The way that grows: from a ride or stall over free grass to the nearest path that leads to the gate. */
import { beside } from './stays.js';

/** A way that grows is at most this long, in tiles. */
const FAR = 14;

/**
 * @param {import('./grid.js').Grid} grid
 * @param {Uint8Array} net the paths that lead to the gate
 * @param {number[]} starts tiles of which one has to be reached
 * @param {Set<number>} barred tiles that the way may not use, such as the lot itself
 * @returns {number[]|null} the tiles from a start to beside the network, without those that are in it. Null: no way
 */
export function wayTo(grid, net, starts, barred) {
  // A way that grows by itself never crosses the boats: a bridge over them is for the child to draw.
  const ok = (tile) => !barred.has(tile) && grid.walk(tile) && !grid.sailed()[tile];
  const joins = (tile) => net[tile] === 1 || beside(tile).some((next) => net[next] === 1 && !barred.has(next) && grid.pass(tile, next));
  const from = new Map();
  let line = starts.filter(ok);
  for (const tile of line) from.set(tile, -1);
  for (let far = 0; far <= FAR && line.length; far++) {
    const found = line.find(joins);
    if (found !== undefined) {
      const way = [];
      for (let tile = found; tile !== -1; tile = from.get(tile)) if (!net[tile]) way.push(tile);
      return way.reverse();
    }
    const next = [];
    for (const tile of line) {
      for (const to of beside(tile)) {
        if (!from.has(to) && ok(to) && grid.pass(tile, to)) {
          from.set(to, tile);
          next.push(to);
        }
      }
    }
    line = next;
  }
  return null;
}
