/**
 * @file Takes out the bends that go round nothing: a piece of rail is laid anew the short way, close to where it was,
 * when that saves some length. Stops and the straight rails behind them stay as they are.
 */
import { N } from '../../shared/iso.js';
import { open } from './ground.js';
import { takenBy } from './halts.js';
import { claim } from './leg.js';
import { fieldOf, route } from './route.js';
import { clipped } from './way.js';

/** Pieces of these many tiles are looked at, the long ones first, and each begins so far after the one before. */
const SPANS = [18, 11, 7];
const EVERY = 3;
/** The new piece stays within this many tiles of the old one. */
const NEAR = 3;
/** A bend counts as so many tiles of rail, and the new piece is taken when it saves this much, counted so. */
const BEND = 0.6;
const SAVES = 0.9;
const MOST = 800;
/** A point of the line that a rail was this close to has one still within the second of these. */
const CLOSE = 2.5;
const LOOSE = 3.5;

/** Whether a rail lies within `far` tiles of a point of the line. */
const near = (rails, [u, v], far) => rails.some(({ tile }) => {
  const a = (tile % N) + 0.5 - u;
  const b = Math.floor(tile / N) + 0.5 - v;
  return a * a + b * b <= far * far;
});

/** What a piece of rail costs: its length, and its bends, the one into it counted too. */
const cost = (before, dirs) => dirs.reduce((sum, dir, k) => sum + (dir % 2 ? 1.414 : 1) + (dir === (k ? dirs[k - 1] : before) ? 0 : BEND), 0);

/**
 * The piece of `rails` after place `i` up to place `j` laid anew the short way, or null when that saves too little.
 * @param {Uint8Array} ground @param {ReturnType<import('./route.js').searchRoom>} room
 * @param {import('./halts.js').Laid} laid @param {number} i @param {number} j
 * @yields {void}
 * @returns {Generator<void, import('./halts.js').Rail[]|null>}
 */
function* shorter(ground, room, { rails, closed }, i, j, drawn) {
  const old = rails.slice(i + 1, j + 1);
  if (rails.slice(Math.max(0, i - 1), j + 1).some((rail) => rail.halt)) return null;
  const before = rails.slice(0, i + 1);
  const used = takenBy([...before, ...rails.slice(j)], false, before.length);
  if (!used) return null;
  // A loop comes round from its last rail to its first.
  if (closed) for (const corner of clipped(rails[rails.length - 1].tile, rails[0].dir)) used[corner] ||= 2;
  fieldOf(rails.slice(i, j + 1).map(({ tile }) => [(tile % N) + 0.5, Math.floor(tile / N) + 0.5]), room.field, NEAR);
  const from = { tile: rails[i].tile, dir: rails[i].dir, straight: !open(ground, rails[i].tile) };
  const map = { ground, used, end: -1, hold: 0.05, most: MOST };
  const found = yield* route(map, room, from, { tile: rails[j].tile, dir: rails[j].dir });
  if (!found) return null;
  const [was, now] = [old.map((rail) => rail.dir), found.slice(1).map(([, dir]) => dir)];
  if (cost(rails[i].dir, was) - cost(rails[i].dir, now) < SAVES) return null;
  const steps = found.slice(1).map(([tile, dir], k) => /** @type {[number, number, number]} */ ([found[k][0], dir, tile]));
  const arrive = steps.pop();
  if (!claim(used, steps) || clipped(arrive[0], arrive[1]).some((corner) => used[corner] === 1)) return null;
  const piece = [...steps.map(([, dir, tile]) => ({ tile, dir, halt: null })), rails[j]];
  // What was drawn stays as near as it was: a bend that follows the line is one that goes round something.
  const rest = [...before, ...piece, ...rails.slice(j + 1)];
  return drawn.some((point) => near(old, point, CLOSE) && !near(rest, point, LOOSE)) ? null : piece;
}

/**
 * @param {Uint8Array} ground with its crossings marked @param {ReturnType<import('./route.js').searchRoom>} room
 * @param {import('./halts.js').Laid} laid @param {[number, number][]} drawn the line of the finger
 * @yields {void}
 * @returns {Generator<void, import('./halts.js').Laid>}
 */
export function* smooth(ground, room, laid, drawn) {
  let { rails } = laid;
  for (const span of SPANS) {
    for (let i = 0; i + span < rails.length; i += EVERY) {
      const piece = yield* shorter(ground, room, { rails, closed: laid.closed }, i, i + span, drawn);
      if (piece) rails = [...rails.slice(0, i + 1), ...piece, ...rails.slice(i + span + 1)];
      yield;
    }
  }
  return { rails, closed: laid.closed };
}
