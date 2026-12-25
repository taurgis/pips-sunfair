/**
 * @file The crowns of what grows by itself, and the rails of a coaster. Where a crown would reach into the cars, the
 * tree makes way, as what grows under the rails does; its tile stays free to build on. This follows from the saved
 * points alone, so a coaster that was saved before has its room too.
 */
import { unpack } from './curve.js';
import { fromPoints } from './track.js';
import { outside } from './piece-posts.js';
import { BELOW, SIZE, SPINE } from './rules.js';
import { tallOf } from './tall.js';

/** How far a crown reaches from the trunk, in tiles, where that is much further than the trunk (art/models). */
const CROWN = { tree: 0.87, tree2: 0.65, pink: 1.04, palm: 1.27 };
/** The cars and who sits in them, to each side of the middle of the rails. */
const CARS = 0.45;
/** With rails that lean further than this (the part of up that still points up), riders are looked for along their own up. */
const LEANS = 0.7;
const RIDERS = [0.6, 1.1];

/** The saved points of a track → for each tile of the island its samples of rail there: x, y, height. */
const laid = new WeakMap();

/** @param {number[]|import('./track.js').Saved} saved */
function railsOf(saved) {
  let rails = laid.get(saved);
  if (rails) return rails;
  laid.set(saved, rails = new Map());
  const track = /** @type {any} */ ('pieces' in saved ? fromPoints(saved) : unpack(Array.isArray(saved) ? saved : saved.points));
  const { n, x, y, h } = track;
  const note = (u, v, height) => {
    const tile = Math.floor(v) * SIZE + Math.floor(u);
    let here = rails.get(tile);
    if (!here) rails.set(tile, here = []);
    here.push(u, v, height);
  };
  for (let i = 0; i < n; i++) {
    note(x[i], y[i], h[i]);
    if (!track.frames) continue;
    // where the rails lie over, who rides hangs beside them or under them: there they are room to keep too
    const under = outside(track, i);
    const [ux, uy, uh] = [(x[i] - under[0]) / SPINE, (y[i] - under[1]) / SPINE, (h[i] - under[2]) / SPINE];
    if (uh < LEANS) for (const far of RIDERS) note(x[i] + ux * far, y[i] + uy * far, h[i] + uh * far);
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
