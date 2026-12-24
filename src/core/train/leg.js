/**
 * @file A piece of rail along a piece of line, from where rails lie to where they are to arrive, that crosses none of
 * the rails laid before it.
 */
import { N } from '../../shared/iso.js';
import { LIE, SEA } from './ground.js';
import { fieldOf, route } from './route.js';
import { clipped } from './way.js';

/** How far apart, in tiles, are the points of the line past which the search for a leg is led. */
const EVERY = [5, 9, 99];

/** Marks what the rails and bends of a piece of way take, and gives false when one of them was taken already. */
export function claim(used, steps) {
  for (const [from, dir, tile] of steps) {
    if (used[tile] === 1) return false;
    used[tile] = 1;
    for (const corner of clipped(from, dir)) {
      if (used[corner] === 1) return false;
      used[corner] = 2;
    }
  }
  return true;
}

/** The tile near a point where rails can lie, nearest first, or -1. */
export function openNear(ground, [u, v]) {
  const [x, y] = [Math.floor(u), Math.floor(v)];
  let best = -1;
  let far = 6.5;
  for (let b = -2; b <= 2; b++) {
    for (let a = -2; a <= 2; a++) {
      const tile = (y + b) * N + x + a;
      const d = (x + a + 0.5 - u) * (x + a + 0.5 - u) + (y + b + 0.5 - v) * (y + b + 0.5 - v);
      if (d < far && ground[tile] & (LIE | SEA)) {
        best = tile;
        far = d;
      }
    }
  }
  return best;
}

/** The open tile near the last point of a line that has one, or -1. */
function lastOpen(ground, line) {
  for (let k = line.length - 1; k >= 0; k--) {
    const tile = openNear(ground, line[k]);
    if (tile >= 0) return tile;
  }
  return -1;
}

/**
 * New tiles of rail along a line, each with the tile before and the direction into it. The search is led past points of
 * the line, so far apart as `every` says; when that finds nothing, the next of them is tried. With a `goal`, the step
 * that arrives there is not part of the answer: the goal is laid already. Without one it ends near the end of the line.
 * When there is no room, `map.used` is as before.
 * @param {{ ground: Uint8Array, used: Uint8Array, end: number, hold?: number, within?: number, pass?: number }} map
 * @param {ReturnType<typeof import('./route.js').searchRoom>} room
 * @param {[number, number][]} line @param {{ tile: number, dir: number, straight: boolean }} from
 * @param {{ tile: number, dir: number }|null} goal @param {number} reach @param {number[]} [every]
 * @yields {void}
 * @returns {Generator<void, [number, number, number][]|null>}
 */
export function* leg(map, room, line, from, goal, reach, every = EVERY) {
  fieldOf(line, room.field, reach);
  const before = map.used.slice();
  const end = goal ? -1 : lastOpen(map.ground, line);
  if (!goal && end < 0) return null;
  for (const step of every) {
    const via = [];
    for (let k = step; k < line.length - 3; k += step) if (openNear(map.ground, line[k]) >= 0) via.push(line[k]);
    const found = yield* route(map, room, from, { ...(goal ?? { near: end }), via });
    if (!found) continue;
    const steps = found.slice(1).map(([tile, dir], i) => /** @type {[number, number, number]} */ ([found[i][0], dir, tile]));
    const arrive = goal ? steps.pop() : null;
    if (claim(map.used, steps) && !(arrive && clipped(arrive[0], arrive[1]).some((corner) => map.used[corner] === 1))) return steps;
    map.used.set(before);
  }
  return null;
}
