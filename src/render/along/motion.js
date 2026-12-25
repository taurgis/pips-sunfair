/**
 * @file How a visitor walks in 3D: a rabbit hops with both feet at once, a duck and a penguin waddle from one foot to the
 * other, the others scurry. The same rounds as their pictures (art/models/animals/walks.js), moving the feet of the
 * standing shape (parts 1 and 2) instead of drawing every pose. Pure numbers, in tiles and turns.
 */
import { WALK } from '../crowd/looks.js';

/** Of a round on the ground: a hop, and each step. */
const HOP_DOWN = 0.4;
const STEP_DOWN = 0.62;
const HOPS = new Set(['rabbit', 'mouse']);
const WADDLES = new Set(['duck', 'penguin']);

const smooth = (u) => u * u * (3 - 2 * u);

/**
 * @typedef {{ lift: number, roll: number, pitch: number, ahead: number[], up: number[] }} Gait
 * `lift` of the body, `roll` and `pitch` in turns; `ahead` and `up` of the two feet
 */

/** @returns {Gait} */
export const gait = () => ({ lift: 0, roll: 0, pitch: 0, ahead: [0, 0], up: [0, 0] });

/** @param {string} animal @param {number} frame the picture of the round @param {Gait} into */
export function walkOf(animal, frame, into) {
  const about = WALK[animal];
  into.lift = into.roll = into.pitch = 0;
  into.ahead[0] = into.ahead[1] = into.up[0] = into.up[1] = 0;
  if (!about) return into;
  const phase = frame / about.frames;
  if (HOPS.has(animal)) {
    const reach = HOP_DOWN * about.stride;
    const u = phase < HOP_DOWN ? 0 : (phase - HOP_DOWN) / (1 - HOP_DOWN);
    const squat = phase < HOP_DOWN ? Math.sin((Math.PI * phase) / HOP_DOWN) : 0;
    const air = Math.sin(Math.PI * u);
    into.lift = u ? 0.2 * u * (1 - u) : -0.02 * squat;
    into.pitch = (0.1 + (u ? 0.06 * air : 0.08 * squat)) / (2 * Math.PI) / 2;
    const ahead = u ? reach * (smooth(u) - 0.5) : reach * (0.5 - phase / HOP_DOWN);
    into.ahead[0] = into.ahead[1] = ahead;
    into.up[0] = into.up[1] = u ? into.lift + 0.022 * air : 0;
    return into;
  }
  const reach = STEP_DOWN * about.stride;
  for (let foot = 0; foot < 2; foot++) {
    const own = (phase + foot / 2) % 1;
    if (own < STEP_DOWN) into.ahead[foot] = reach * (0.5 - own / STEP_DOWN);
    else {
      const u = (own - STEP_DOWN) / (1 - STEP_DOWN);
      into.ahead[foot] = reach * (smooth(u) - 0.5);
      into.up[foot] = 0.03 * Math.sin(Math.PI * u);
    }
  }
  const sway = Math.sin(2 * Math.PI * phase);
  into.roll = WADDLES.has(animal) ? 0.014 * sway : 0.004 * sway;
  into.lift = 0.008 * Math.abs(sway);
  return into;
}
