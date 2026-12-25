/**
 * @file Buttons, the strip, the evening card and the camera. The form of a sound:
 *
 * - `plan(k, rng, detail)`: the steps (`audio/steps.js`); `k(index, octave)` is a note in the key.
 * - `trim`: a factor on the levels of the plan, set so that it lands on `target`.
 * - `target`: how loud its punch is in the mix, in LUFS (`tools/sound-levels.mjs`).
 * - `limits`: longest audible time in seconds, and the range of the dry peak on the effects bus.
 * - `forms`: details that change what it plays; the tests and the meter try each of them.
 * - `by`: the field of the detail that makes it another sound (two of them can play at once).
 * - `dip`: `[depth, seconds]`, how far the music steps back under it, and for how long.
 * - `telling`: it says what happened, so Pip does not talk through it.
 * - `gap`: seconds in which a second call is not heard (without it, 0.05).
 */
import { midiToFrequency } from '../music/theory.js';
import { note, noise, whoosh, pop, tone } from '../steps.js';

const hz = midiToFrequency;

export const UI_SOUNDS = {
  // Any button: one soft wooden note, on either of two bars.
  button: {
    trim: 1, target: -23, limits: [0.45, 0.05, 0.45],
    plan: (k, rng) => [
      note(rng() < 0.5 ? 'marimba' : 'kalimba', k([0, 1, 2][Math.floor(rng() * 3)]), 0, 0.1, 0.34, rng),
      pop(0, 760, 0.03),
    ],
  },
  // Step back: three quick notes down and a soft sweep.
  undo: {
    trim: 0.6, target: -20, limits: [0.75, 0.1, 0.55],
    plan: (k, rng) => [
      ...[4, 2, 0].map((s, n) => note('kalimba', k(s, -1), n * 0.06, 0.1, 0.45, rng)),
      note('kalimba', k(2), 0.12, 0.08, 0.36, rng),
      whoosh(0, 0.24, 2900, 900, 0.34),
    ],
  },
  // And forward again: the same notes, going up.
  redo: {
    trim: 0.6, target: -20, limits: [0.75, 0.1, 0.55],
    plan: (k, rng) => [
      ...[0, 2, 4].map((s, n) => note('kalimba', k(s, -1), n * 0.06, 0.1, 0.45, rng)),
      note('kalimba', k(4), 0.18, 0.08, 0.36, rng),
      whoosh(0, 0.24, 900, 2900, 0.34),
    ],
  },
  // It cannot stand there: one soft wooden "bom", never a buzzer.
  no: {
    trim: 1.2, target: -24, limits: [0.55, 0.05, 0.5],
    plan: (k, rng) => [
      note('marimba', k(1, -1), 0, 0.16, 0.22, rng),
      tone(0, 0.16, hz(k(1)), hz(k(0)), 0.14, 'triangle', 0.012),
      tone(0.004, 0.12, hz(k(3)), hz(k(2)), 0.05, 'sine', 0.012),
      noise(0.002, 0.04, 1200, 0.08),
    ],
  },
  // Something is taken from the strip, or picked up off the ground: a small lift.
  pick: {
    trim: 0.76, target: -24, limits: [0.5, 0.03, 0.5],
    plan: (k, rng) => [
      tone(0, 0.09, hz(k(0)), hz(k(3)), 0.11, 'sine', 0.008),
      note('kalimba', k(4), 0.05, 0.1, 0.3, rng),
    ],
  },
  // A letter for tomorrow goes into the box: paper, and a yes.
  letter: {
    trim: 0.85, target: -23, limits: [0.9, 0.04, 0.6],
    plan: (k, rng) => [
      noise(0, 0.06, 3400, 0.26),
      noise(0.07, 0.05, 2600, 0.18),
      whoosh(0.02, 0.16, 2200, 3600, 0.12),
      note('marimba', k(2), 0.16, 0.14, 0.32, rng),
      note('marimba', k(4), 0.26, 0.18, 0.34, rng),
    ],
  },
  // The photo: a shutter in two clicks, and a little glint.
  photo: {
    trim: 1.84, target: -22, limits: [0.8, 0.05, 0.7],
    plan: (k, rng) => [
      noise(0, 0.02, 3800, 0.55),
      tone(0, 0.03, 900, 500, 0.08),
      noise(0.09, 0.025, 2400, 0.45),
      tone(0.09, 0.035, 620, 380, 0.07),
      note('bell', k(7), 0.14, 0.2, 0.18, rng),
    ],
  },
  // The evening card comes: a slow way down, as a music box.
  evening: {
    telling: true, trim: 1, target: -21, limits: [2.6, 0.08, 0.7], dip: [0.5, 1.6],
    plan: (k, rng) => [
      ...[[4, 0], [2, 0.28], [3, 0.56], [0, 0.9]].map(([s, at]) => note('bell', k(s), at, 0.4, 0.28, rng)),
      note('marimba', k(0, -1), 0.9, 0.6, 0.3, rng),
    ],
  },
  // A new morning: up, and a bird.
  morning: {
    telling: true, trim: 0.86, target: -21, limits: [2, 0.08, 0.7], dip: [0.6, 1.2],
    plan: (k, rng) => [
      ...[0, 2, 4].map((s, n) => note('kalimba', k(s), n * 0.16, 0.2, 0.36, rng)),
      note('bell', k(5), 0.5, 0.4, 0.24, rng),
      tone(0.75, 0.08, 2900, 3900, 0.06, 'sine', 0.01),
      tone(0.88, 0.1, 3300, 4300, 0.05, 'sine', 0.01),
    ],
  },
};
