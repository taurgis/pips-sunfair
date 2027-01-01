/**
 * @file A coaster asked for `here` comes where its line is, or not at all (docs/rides/coaster.md). The planner looks
 * further and further for room, and a coaster that turns up across the island is not what a child drew. Then the answer
 * has the round that the line gives on ground where nothing stands, and what is in its way: the child carries that one,
 * and every place it is taken to is asked in the same way.
 */
import { makeField } from '../coaster/field.js';
import { trackSteps } from '../coaster/index.js';
import { BELOW } from '../coaster/rules.js';
import { siteOf } from '../coaster/site.js';
import { RIDES } from '../../shared/catalog/index.js';
import { N, inIsland, tileOf } from '../../shared/iso.js';
import { inTheWay } from './blocked.js';
import { gridOf } from './grid.js';

/** So far the middle of a coaster may lie from the middle of its line, in tiles, and still be where it was drawn. */
const AWAY = 5;
/** Where the round on empty ground is worked out: the middle of the island, with room on every side. */
const MIDDLE = N / 2;

/** Ground with nothing on it: the planner has no reason to go anywhere but where the line is. */
const NOWHERE = {
  solid: [], wild: [], open: () => true, walk: () => false, wet: () => false, pond: () => false, lot: () => true, fits: () => true,
};

/** The middle of the box round these places. */
function middle(x, y) {
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < x.length; i++) {
    left = Math.min(left, x[i]);
    right = Math.max(right, x[i]);
    top = Math.min(top, y[i]);
    bottom = Math.max(bottom, y[i]);
  }
  return [(left + right) / 2, (top + bottom) / 2];
}

/**
 * Whether these rails lie where the line was drawn.
 * @param {[number, number][]} line @param {{ x: ArrayLike<number>, y: ArrayLike<number> }} track
 */
export function lies(line, track) {
  const [a, b] = middle(line.map(([x]) => x), line.map(([, y]) => y));
  const [u, v] = middle(track.x, track.y);
  return (u - a) * (u - a) + (v - b) * (v - b) <= AWAY * AWAY;
}

/** The same rails so many tiles further, only to be drawn. */
function further(track, dx, dy) {
  const { x, y, base, station } = track;
  return {
    ...track, x: x.map((u) => u + dx), y: y.map((v) => v + dy),
    ...(station ? { station: { ...station, x: station.x + dx, y: station.y + dy } } : {}),
    ...(base ? { base: further(base, dx, dy) } : {}),
  };
}

/** The last shape: a line that is carried about is the same line, whole tiles further. */
let last = { key: '', track: /** @type {any} */ (null) };

/**
 * The round of a line on empty ground, where the line is. The same to the last number wherever it is carried.
 * @yields {void}
 */
function* shapeOf(line, high, sort) {
  const [ox, oy] = [Math.round(line[0][0]) - MIDDLE, Math.round(line[0][1]) - MIDDLE];
  const moved = line.map(([x, y]) => /** @type {[number, number]} */ ([Math.round((x - ox) * 256) / 256, Math.round((y - oy) * 256) / 256]));
  const key = JSON.stringify([moved, high, sort.name]);
  if (key !== last.key) {
    const drawn = /** @type {any} */ (yield* trackSteps(moved, NOWHERE, high, sort));
    last = { key, track: drawn.ok ? drawn.track : null };
  }
  return last.track && further(last.track, ox, oy);
}

/** The tiles under the rails where something is as high as they are, or no land. @returns {[number, number][]} */
function under(field, { n, x, y, h }) {
  const found = new Map();
  for (let i = 0; i < n; i++) {
    if (field.open(x[i], y[i]) && field.top(x[i], y[i]) <= h[i] - BELOW) continue;
    found.set(`${Math.floor(x[i])},${Math.floor(y[i])}`, [Math.floor(x[i]), Math.floor(y[i])]);
  }
  return [...found.values()];
}

/** The tiles that the low rails need and cannot have, such as a road; the station is looked at by itself. */
function lowOnTaken(grid, { n, x, y, h }, spot) {
  const found = new Map();
  for (let i = 0; i < n; i++) {
    const [u, v] = [Math.floor(x[i]), Math.floor(y[i])];
    if (h[i] >= 2 || (u >= spot.x && u < spot.x + spot.w && v >= spot.y && v < spot.y + spot.h)) continue;
    if (!inIsland(u, v) || !(grid.free(tileOf(u, v)) || grid.openWater(tileOf(u, v)))) found.set(`${u},${v}`, [u, v]);
  }
  return [...found.values()];
}

/**
 * What the answer to `here` says when the coaster does not come here.
 * @param {{ state: any, world: any }} park @param {[number, number][]} line @param {number[]} high
 * @param {import('../coaster/sorts.js').Sort} sort
 * @returns {Generator<void, { spot?: any, blocked?: [number, number][], coaster?: any }>}
 * @yields {void}
 */
export function* notHere({ state, world }, line, high, sort) {
  const track = yield* shapeOf(line, high, sort);
  if (!track) return {};
  const grid = gridOf(state, world);
  const field = makeField(siteOf({ state, world }));
  yield;
  const { x, y } = track.station;
  const { w, h } = RIDES[sort.ride];
  const meant = inTheWay(grid, sort.ride, x + w / 2, y + h / 2, 0);
  let tiles = under(field, track);
  if (!tiles.length && !meant.blocked.length) tiles = lowOnTaken(grid, track, meant.spot);
  const blocked = [...new Map([...meant.blocked, ...tiles].map((spot) => [String(spot), spot])).values()];
  return { spot: meant.spot, blocked: blocked.filter(([u, v]) => u >= 0 && v >= 0 && u < N && v < N), coaster: track };
}
