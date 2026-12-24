/**
 * @file In the evening, hearts rise from the rides and drift to the clouds of the next area that they will open.
 * They move on the clock of the screen, so they go on under the evening card. Calm: they hang over the rides and
 * fade in and out.
 */
import { rnd } from '../../core/world/noise.js';
import { AREAS } from '../../shared/catalog/index.js';

/** @typedef {import('./specks.js').Specks} Specks */

/** From this tick on, and all of them there so many ticks later. */
export const FROM = 1140;
const COME = 30;
/** Seconds of one heart's way, tiles that it drifts, and how high it gets. */
const LASTS = 8;
const FAR = 5;
const HIGH = 3.6;
const MOST = 24;
const RED = [1, 0.45, 0.55];
const LIGHT = [1, 0.78, 0.82];
/** A heart of squares of 3 pixels: [across, up]. */
const SHAPE = [
  [-6, 6], [-3, 6], [3, 6], [6, 6],
  [-6, 3], [-3, 3], [0, 3], [3, 3], [6, 3],
  [-3, 0], [0, 0], [3, 0],
  [0, -3],
];

/**
 * The middle of the next area that opens, or null when all are open.
 * @param {string[]} open @returns {[number, number] | null}
 */
export function cloudToOpen(open) {
  const next = AREAS.find((area) => !open.includes(area.name));
  return next ? /** @type {[number, number]} */ (next.middle) : null;
}

/** @param {Specks} specks @param {number} x @param {number} height @param {number} y @param {number} much */
function heart(specks, x, height, y, much) {
  for (let i = 0; i < SHAPE.length; i++) specks.at(x, height, y, SHAPE[i][0], SHAPE[i][1], 3, i === 0 ? LIGHT : RED, much);
}

/**
 * @param {Specks} specks @param {number} t @param {number} seconds the clock of the screen
 * @param {[number, number][]} from where the rides are @param {[number, number] | null} to @param {boolean} calm
 */
export function hearts(specks, t, seconds, from, to, calm) {
  if (t < FROM || !to || !from.length) return;
  const come = Math.min(1, (t - FROM) / COME);
  const many = Math.min(MOST, from.length * 3);
  for (let k = 0; k < many; k++) {
    const [x, y] = from[k % from.length];
    const turn = seconds / LASTS + k * 0.618;
    const p = turn - Math.floor(turn);
    const lap = Math.floor(turn) % 97;
    const away = Math.hypot(to[0] - x, to[1] - y) || 1;
    const go = calm ? 0 : p * FAR;
    const aside = (rnd(k, lap, 3) - 0.5) * 1.6 + (calm ? 0 : Math.sin(p * 9 + k) * 0.12);
    const much = come * Math.min(1, p * 5, (1 - p) * 3);
    heart(specks, x + ((to[0] - x) / away) * go + aside, calm ? 2 + (k % 3) * 0.3 : 1.6 + p * HIGH,
      y + ((to[1] - y) / away) * go - aside, much);
  }
}
