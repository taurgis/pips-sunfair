/** @file What is bought, the toilet and the bin that eats. The form of a sound: see `ui.js`. */
import { note, noise, glide, whoosh, pop, tone, bubbles } from '../steps.js';

const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);

export const STALL_SOUNDS = {
  // Ice cream: two soft plops of the scoop and a tiny bell.
  icecream: {
    trim: 1.47, target: -25, limits: [1, 0.03, 0.55], gap: 0.3,
    plan: (k, rng) => [
      tone(0, 0.09, around(rng, 260), 620, 0.11, 'sine', 0.01),
      noise(0, 0.03, 900, 0.14),
      tone(0.22, 0.09, around(rng, 320), 760, 0.1, 'sine', 0.01),
      noise(0.22, 0.03, 1100, 0.12),
      note('bell', k(7), 0.4, 0.2, 0.16, rng),
    ],
  },
  // Chips: a paper cone, and crunch, crunch.
  chips: {
    trim: 1.74, target: -26, limits: [0.9, 0.02, 0.55], gap: 0.3,
    plan: (k, rng) => [
      whoosh(0, 0.12, 2400, 3600, 0.2),
      ...[0.18, 0.23, 0.42, 0.47].map((at) => noise(at, 0.035, around(rng, 2600, 0.3), 0.42)),
      tone(0.18, 0.04, 420, 260, 0.05),
    ],
  },
  // A drink: glugging into the cup, then a slurp.
  drink: {
    trim: 1.96, target: -25, limits: [1.3, 0.03, 0.55], gap: 0.3,
    plan: (k, rng) => [
      ...bubbles(rng, { at: 0, count: 6, gap: 0.075, freq: 380, rise: 1.12, peak: 0.08 }),
      whoosh(0.02, 0.45, 1200, 2400, 0.1),
      glide(0.6, 0.28, 700, 1250, 0.03, 'sawtooth'),
      noise(0.62, 0.2, 1900, 0.1),
    ],
  },
  // The toilet: a wooden door and a swirl of water. Friendly, not funny.
  flush: {
    trim: 0.7, target: -28, limits: [1.6, 0.02, 0.5], gap: 0.6,
    plan: (k, rng) => [
      tone(0, 0.07, around(rng, 280), 170, 0.09),
      noise(0, 0.025, 1500, 0.2),
      whoosh(0.2, 0.9, 2200, 600, 0.26, 0.8),
      ...bubbles(rng, { at: 0.6, count: 4, gap: 0.11, freq: 620, rise: 0.86, peak: 0.04 }),
    ],
  },
  // The bin eats: lid, chomp, chomp, and "mmm".
  bin: {
    trim: 2.26, target: -25, limits: [1.3, 0.04, 0.6], gap: 0.4,
    plan: (k, rng) => [
      noise(0, 0.02, 2600, 0.3),
      tone(0, 0.06, 500, 380, 0.07, 'triangle'),
      ...[0.14, 0.34].flatMap((at) => [noise(at, 0.05, around(rng, 1300), 0.3), tone(at, 0.09, around(rng, 320), 150, 0.11)]),
      glide(0.56, 0.3, 300, 390, 0.06, 'triangle'),
      pop(0.9, 640, 0.08),
    ],
  },
};
