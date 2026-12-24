/** @file A stroke over the ground, as tiles for a path or as a line of points for a coaster. */
import { inIsland, tileOf } from '../shared/iso.js';

/**
 * The tiles under a stroke, side by side: two that follow each other share an edge, so that somebody can walk
 * from one to the next.
 * @param {[number, number][]} spots in tiles
 * @returns {number[]} tiles, each once, in the order in which they were drawn
 */
export function tilesAlong(spots) {
  const tiles = new Set();
  let at = null;
  const put = (x, y) => {
    if (inIsland(x, y)) tiles.add(tileOf(x, y));
  };
  for (const [sx, sy] of spots) {
    const to = [Math.floor(sx), Math.floor(sy)];
    if (!at) {
      at = [...to];
      put(...to);
    }
    while (at[0] !== to[0] || at[1] !== to[1]) {
      const [dx, dy] = [to[0] - at[0], to[1] - at[1]];
      if (Math.abs(dx) >= Math.abs(dy)) at[0] += Math.sign(dx);
      else at[1] += Math.sign(dy);
      put(at[0], at[1]);
    }
  }
  return [...tiles];
}

/** A stroke without the points that hardly go further. @param {[number, number][]} spots @returns {[number, number][]} */
export function thinned(spots, step = 0.25) {
  const line = [];
  for (const [x, y] of spots) {
    const last = line[line.length - 1];
    if (!last || Math.hypot(x - last[0], y - last[1]) >= step) line.push([x, y]);
  }
  return line;
}
