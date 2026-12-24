/**
 * @file A small voice for each kind of visitor, loosely after the real animal (a rabbit's soft grunt,
 * a hedgehog's snuffle, an African penguin's short bray, a mouse's squeak, a mole's twitter, a duck's
 * double quack), made small and friendly. Pitched voices take their notes from the key.
 */
import { midiToFrequency } from '../music/theory.js';
import { noise, tone, glide } from '../steps.js';

const hz = midiToFrequency;

/** `f(index, octave)` is a note of the key in Hz. Each voice starts at 0 and takes under half a second. */
const VOICES = {
  rabbit: (f) => [
    tone(0, 0.07, f(0, 0), f(1, 0), 0.09, 'triangle', 0.012),
    tone(0.09, 0.09, f(2, 0), f(1, 0), 0.08, 'triangle', 0.012),
  ],
  hedgehog: () => [
    noise(0, 0.05, 1300, 0.2),
    noise(0.08, 0.05, 1100, 0.18),
    noise(0.19, 0.08, 1700, 0.24),
  ],
  penguin: (f) => [
    glide(0, 0.14, f(0, 0), f(2, 0), 0.06, 'sawtooth'),
    glide(0.17, 0.2, f(3, 0), f(0, 0), 0.07, 'sawtooth'),
  ],
  mouse: (f) => [
    tone(0, 0.08, f(5, 1), f(7, 1), 0.06, 'sine', 0.012),
    tone(0.1, 0.06, f(6, 1), f(7, 1), 0.05, 'sine', 0.012),
  ],
  mole: (f) => [
    tone(0, 0.05, f(2, 1), f(4, 1), 0.06, 'sine', 0.008),
    tone(0.07, 0.05, f(3, 1), f(5, 1), 0.06, 'sine', 0.008),
    tone(0.14, 0.05, f(2, 1), f(3, 1), 0.05, 'sine', 0.008),
  ],
  duck: (f) => [
    glide(0, 0.1, f(2, 0), f(1, 0), 0.06, 'sawtooth'),
    glide(0.14, 0.12, f(2, 0), f(0, 0), 0.06, 'sawtooth'),
  ],
  pip: (f) => [
    tone(0, 0.08, f(0, 0), f(4, 0), 0.1, 'triangle', 0.012),
    tone(0.1, 0.1, f(3, 0), f(2, 0), 0.07, 'sine', 0.012),
  ],
};

/** So that each is as loud as the others (tools/sound-levels.mjs). */
const EVEN = { hedgehog: 1.48, penguin: 0.66, mole: 0.83 };

export const WHO = Object.freeze(Object.keys(VOICES));

/**
 * The steps of the voice of `animal`, `at` seconds on and `level` times as loud; nothing for a name
 * that has no voice. `k(index, octave)` is a note of the key.
 */
export function voiceOf(k, animal, at = 0, level = 1) {
  if (!Object.prototype.hasOwnProperty.call(VOICES, animal)) return [];
  const f = (index, octave) => hz(k(index, octave));
  const gain = level * (EVEN[animal] ?? 1);
  return VOICES[animal](f).map((step) => ({ ...step, at: step.at + at, peak: step.peak * gain }));
}

export const ANIMAL_SOUNDS = {
  // A tap on a visitor: it says hello in its own voice.
  animal: {
    by: 'animal', forms: WHO.map((animal) => ({ animal })), trim: 3.4, target: -25, limits: [0.7, 0.02, 0.7],
    plan: (k, rng, { animal } = {}) => voiceOf(k, animal),
  },
};
