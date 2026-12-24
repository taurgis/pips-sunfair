/**
 * @file The shower that can be seen coming: dark clouds that draw in over the sea, west of the island, with their
 * own rain under them, stay while it rains, and drift off. They never hang over the park. Where they are
 * follows from the tick; on the clock of the screen only the drops fall.
 */
import { rnd } from '../../core/world/noise.js';
import { PALETTE } from '../../shared/palette.js';

/** @typedef {import('./specks.js').Specks} Specks */

/** The row of colours of a rain cloud. Rows 240 to 247 are the sky's. */
export const RAIN_CLOUD = 241;
/** So long before the shower they are first seen, and so long after it they are gone. */
export const SEEN_BEFORE = 130;
const GONE_AFTER = 70;
const SHAPES = ['cloud', 'cloud-two', 'cloud-three'];
/** How many, how high, and no shadow (`How`). */
const COUNT = 14;
const HIGH = 3.6;
const NO_SHADOW = 8;
const HALF_AWAY = 16;
const DROP = [0.62, 0.74, 0.92];

const smooth = (v) => {
  const k = v < 0 ? 0 : v > 1 ? 1 : v;
  return k * k * (3 - 2 * k);
};

/** @param {import('../../contracts.js').Painter} painter */
export function sendCloudRow(painter) {
  const dark = [0.5, 0.56, 0.7];
  const palette = PALETTE.map((hex) => `#${[0, 1, 2]
    .map((i) => Math.round(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * dark[i]).toString(16).padStart(2, '0')).join('')}`);
  painter.colours?.(RAIN_CLOUD, { palette });
}

/**
 * Where cloud `i` is at tick t, or null while it is not there. Over the sea only: left of the western coast.
 * @param {number} i @param {[number, number]} shower @param {number} t
 * @returns {{ x: number, y: number, height: number, thin: boolean } | null}
 */
export function cloudAt(i, [from, to], t) {
  const start = from - SEEN_BEFORE + i * 3;
  const end = to + GONE_AFTER - (i % 5) * 4;
  if (t < start || t >= end) return null;
  const near = smooth((t - start) / (from - start + 30));
  const away = smooth((t - to) / (end - to));
  return {
    x: -15 - rnd(i, 1, 91) * 7 + near * (13 + rnd(i, 2, 91) * 2) - away * 9,
    y: 6 + (i / COUNT) * 56 + (rnd(i, 3, 91) - 0.5) * 4 + away * 6,
    height: HIGH + rnd(i, 4, 91) * 1.4,
    thin: t - start < 12 || end - t < 24,
  };
}

/**
 * @param {Specks} specks @param {import('../../contracts.js').Painter} painter
 * @param {[number, number] | null} shower @param {number} t @param {number} seconds @param {boolean} calm
 */
export function clouds(specks, painter, shower, t, seconds, calm) {
  if (!shower || t < shower[0] - SEEN_BEFORE || t > shower[1] + GONE_AFTER) return;
  for (let i = 0; i < COUNT; i++) {
    const at = cloudAt(i, shower, t);
    if (!at) continue;
    const id = painter.id(SHAPES[i % SHAPES.length], 'e');
    if (id) painter.put(id, at.x, at.height, at.y, 0, NO_SHADOW | (at.thin ? HALF_AWAY : 0), RAIN_CLOUD);
    // Its own rain hangs under it, from some way off.
    if (at.thin) continue;
    for (let j = 0; j < 7; j++) {
      const turn = (calm ? 0 : seconds * 0.55) + rnd(i, j, 92);
      const p = turn - Math.floor(turn);
      const dx = (rnd(i, j, 93) - 0.5) * 2.2;
      const height = at.height * (1 - p);
      for (let k = 0; k < 3; k++) specks.at(at.x + dx, Math.max(0, height - k * 0.12), at.y - dx * 0.3, -k * 2, 0, 3, DROP, 0.5 - k * 0.12);
    }
  }
}
