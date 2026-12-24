/**
 * @file The shower of a rainy day, for the screen: when it rains, how grey the sky is and how wet the ground.
 * The hours are those of the day itself (`rainOf` in core/day/), so that what a child sees is where the plan
 * has it. It follows from the tick alone, so the sun can go back through it.
 */
import { rainOf } from '../../core/day/around.js';

/** Ticks of soft start and end of the rain, inside its hours: no drop falls outside them. */
const SOFT = 12;
/** The sky turns grey so long before the first drop, and clears so long after the last. */
const GREY_BEFORE = 55;
const GREY_AFTER = 45;
/** The ground is soaked after so long, and dry again so long after the shower. */
const SOAK = 40;
export const DRIES = 190;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};

/**
 * The hours of the shower, or null on a dry day.
 * @param {{ kind: string, day: number } | null | undefined} input a `DayInput`
 * @returns {[number, number] | null}
 */
export const showerOf = (input) => (input ? /** @type {[number, number] | null} */ (rainOf(input)) : null);

/** @typedef {{ raining: boolean, rain: number, cover: number, wet: number }} Weather  all but the first 0 to 1 */

/**
 * @param {[number, number] | null} shower @param {number} t
 * @param {Weather} [out] written into, so that a frame makes no garbage
 * @returns {Weather}
 */
export function weatherAt(shower, t, out = { raining: false, rain: 0, cover: 0, wet: 0 }) {
  if (!shower) {
    out.raining = false;
    out.rain = out.cover = out.wet = 0;
    return out;
  }
  const [from, to] = shower;
  out.raining = t >= from && t < to;
  out.rain = out.raining ? smooth(Math.min(t - from, to - t) / SOFT) : 0;
  out.cover = smooth((t - (from - GREY_BEFORE)) / GREY_BEFORE) * smooth((to + GREY_AFTER - t) / GREY_AFTER);
  out.wet = t <= from ? 0 : clamp01((t - from) / SOAK) * clamp01((to + DRIES - t) / (DRIES - 20));
  return out;
}
