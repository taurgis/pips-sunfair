/**
 * @file Warm air on a warm day: in the hot hours it trembles up from the paths, and after a shower the puddles
 * glint in the sun. Both are only to look at; nothing in calm motion.
 */
import { rnd } from '../../core/world/noise.js';
import { HOT } from '../../core/day/around.js';

/** @typedef {import('./specks.js').Specks} Specks */

const WARM = [1, 0.96, 0.82];
const GLINT = [0.97, 1, 1];
/** At most so many places shimmer. */
const SPOTS = 130;
const RISE = 0.7;

/**
 * @param {Specks} specks @param {[number, number][]} paths corners of path tiles
 * @param {number} t @param {number} seconds
 */
export function shimmer(specks, paths, t, seconds) {
  if (t < HOT[0] || t > HOT[1] || !paths.length) return;
  const much = 0.34 * Math.min(1, (t - HOT[0]) / 60, (HOT[1] - t) / 60);
  const every = Math.max(1, paths.length / SPOTS);
  for (let i = 0; i < paths.length; i += every) {
    const k = i | 0;
    const { 0: x, 1: y } = paths[k];
    const turn = seconds * 0.3 + rnd(k, 1, 71);
    const p = turn - Math.floor(turn);
    const lap = Math.floor(turn) % 53;
    const u = x + rnd(k, lap, 72);
    const v = y + rnd(k, lap, 73);
    const fade = much * Math.sin(p * Math.PI);
    // A short upright wave of three squares.
    for (let j = 0; j < 3; j++) {
      const wave = Math.sin(seconds * 3 + j * 1.6 + k) * 2.4;
      specks.at(u, 0.1 + p * RISE, v, wave, j * 5, 3, WARM, fade);
    }
  }
}

/**
 * @param {Specks} specks @param {number[][]} puddles middles of the puddles on paths
 * @param {number} wet 0 to 1 @param {number} rain @param {number} seconds
 */
export function glints(specks, puddles, wet, rain, seconds) {
  if (wet < 0.25 || rain > 0.2) return;
  const much = Math.min(1, (wet - 0.25) / 0.3);
  for (let i = 0; i < puddles.length; i++) {
    const turn = seconds * 0.45 + rnd(i, 1, 81);
    const p = turn - Math.floor(turn);
    if (p > 0.3) continue;
    const lap = Math.floor(turn) % 53;
    const x = puddles[i][0] + (rnd(i, lap, 82) - 0.5) * 0.4 * wet;
    const y = puddles[i][1] + (rnd(i, lap, 83) - 0.5) * 0.4 * wet;
    const a = much * Math.sin((p / 0.3) * Math.PI);
    specks.add(x, 0.02, y, 3, GLINT, a);
    specks.at(x, 0.02, y, -4, 0, 3, GLINT, a * 0.5);
    specks.at(x, 0.02, y, 4, 0, 3, GLINT, a * 0.5);
  }
}
