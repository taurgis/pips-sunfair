/**
 * @file Who gets wet in a splash (docs/loops.md): first they squeeze their eyes shut against the water, then they shake
 * it off, fast from side to side, as a wet animal does: about six times a second for one so small, with the eyes still
 * shut, and dying away. In calm they only squeeze their eyes shut.
 */

/** Seconds after the car came to the water. */
const SHUT = 0.8;
const SHAKE = 1.1;
/** Shakes a second, and how far to each side, in turns. */
const TIMES = 6;
const SWING = 0.055;
const ROLL = 0.04;

const still = { shut: false, turn: 0, roll: 0 };
const out = { shut: true, turn: 0, roll: 0 };

/**
 * @param {number} age seconds since their car came to the water, less than 0 for not at all
 * @param {boolean} calm @param {number} n which of them: no two shake alike
 */
export function wetPose(age, calm, n) {
  const begin = SHUT + (n % 3) * 0.07;
  if (age < 0.05 || age > begin + SHAKE) return still;
  out.turn = 0;
  out.roll = 0;
  if (age > begin && !calm) {
    const u = (age - begin) / SHAKE;
    const wave = Math.sin((age - begin) * TIMES * Math.PI * 2 + n) * Math.sin(Math.PI * u) * (1 - 0.5 * u);
    out.turn = SWING * wave;
    out.roll = ROLL * Math.sin((age - begin) * TIMES * Math.PI * 2 + n - 1.2) * Math.sin(Math.PI * u) * (1 - 0.5 * u);
  }
  return out;
}
