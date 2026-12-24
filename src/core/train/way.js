/**
 * @file The rails of a train as they are saved (contracts.js, `Train`): for each tile `tile << 3 | direction`, the
 * direction of the step that leads into it. And which tiles the rails, their bends and the platforms take.
 */
import { N } from '../../shared/iso.js';
import { DIR, HALT, PLATFORM } from './constants.js';

/** @typedef {import('../../contracts.js').Train} Train */

export const entry = (tile, dir) => tile * 8 + dir;
export const tileIn = (value) => Math.floor(value / 8);
export const dirIn = (value) => value % 8;

/** @returns {number} the tile one step further, or -1 off the island */
export function stepFrom(tile, dir, times = 1) {
  const x = (tile % N) + DIR[dir][0] * times;
  const y = Math.floor(tile / N) + DIR[dir][1] * times;
  return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
}

/** The two tiles that a slanted step from this tile clips at their corners. Empty for a straight step. */
export function clipped(tile, dir) {
  if (dir % 2 === 0) return [];
  const [a, b] = DIR[dir];
  return [tile + a, tile + b * N];
}

/** The direction out of the tile at place `k`: into the next one. At the open end it goes straight on. */
export function outOf(train, k) {
  const next = k + 1 < train.way.length ? k + 1 : train.closed ? 0 : k;
  return dirIn(train.way[next]);
}

/**
 * The six tiles of rail and the four of the platform of a stop. The platform lies to the right (1) or left (-1).
 * @returns {{ dir: number, rails: number[], platform: number[] }}
 */
export function haltOf(train, stop) {
  const n = train.way.length;
  const rails = Array.from({ length: HALT }, (_, k) => tileIn(train.way[(stop.at + k) % n]));
  const dir = dirIn(train.way[stop.at % n]);
  const aside = (dir + stop.side * 2 + 8) % 8;
  return { dir, rails, platform: rails.slice(0, PLATFORM).map((tile) => stepFrom(tile, aside)) };
}

/**
 * Everything on the ground that a railway takes.
 * @param {Pick<Train, 'way'|'closed'|'stops'>} train
 * @returns {{ rails: number[], corners: number[], platforms: number[] }} `corners`: what the slanted pieces clip
 */
export function tilesOf(train) {
  const rails = train.way.map(tileIn);
  const corners = [];
  const n = train.way.length;
  for (let k = train.closed ? 0 : 1; k < n; k++) corners.push(...clipped(rails[(k + n - 1) % n], dirIn(train.way[k])));
  return { rails, corners, platforms: train.stops.flatMap((stop) => haltOf(train, stop).platform) };
}
