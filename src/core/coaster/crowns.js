/**
 * @file The crowns of what grows by itself, and the rails of a coaster. Where a crown would reach into the cars, the
 * tree makes way, as what grows under the rails does; its tile stays free to build on. This follows from the saved
 * points alone, so a coaster that was saved before has its room too.
 */
import { unpack } from './curve.js';
import { fromPoints } from './track.js';
import { BELOW, SIZE } from './rules.js';
import { tallOf } from './tall.js';

/** How far a crown reaches from the trunk, in tiles, where that is much further than the trunk (art/models). */
const CROWN = { tree: 0.87, tree2: 0.65, pink: 1.04, palm: 1.27 };
/** The cars and who sits in them, to each side of the middle of the rails. */
const CARS = 0.45;

/** The saved points of a track → for each tile of the island its samples of rail there: x, y, height. */
const laid = new WeakMap();

/** @param {number[]|import('./track.js').Saved} saved */
function railsOf(saved) {
  let rails = laid.get(saved);
  if (rails) return rails;
  laid.set(saved, rails = new Map());
  const { n, x, y, h } = 'pieces' in saved ? fromPoints(saved) : unpack(Array.isArray(saved) ? saved : saved.points);
  for (let i = 0; i < n; i++) {
    const tile = Math.floor(y[i]) * SIZE + Math.floor(x[i]);
    let here = rails.get(tile);
    if (!here) rails.set(tile, here = []);
    here.push(x[i], y[i], h[i]);
  }
  return rails;
}

/**
 * @param {number[]|import('./track.js').Saved} saved the points of a track, or with its pieces
 * @param {string} kind of what grows
 * @param {number} x where its trunk stands, in tiles
 * @param {number} y
 */
export function crownInRails(saved, kind, x, y) {
  const crown = CROWN[kind];
  if (!crown) return false;
  const reach = crown + CARS;
  const top = tallOf(kind) + BELOW;
  const rails = railsOf(saved);
  for (let ty = Math.floor(y - reach); ty <= Math.floor(y + reach); ty++) {
    for (let tx = Math.floor(x - reach); tx <= Math.floor(x + reach); tx++) {
      const here = rails.get(ty * SIZE + tx) ?? [];
      for (let i = 0; i < here.length; i += 3) {
        if (here[i + 2] < top && Math.abs(here[i] - x) < reach && Math.abs(here[i + 1] - y) < reach) return true;
      }
    }
  }
  return false;
}
