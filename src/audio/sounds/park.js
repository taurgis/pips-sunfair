/** @file What happens in the park: balloons, the sun, hearts, clouds, guests. The form of a sound: see `ui.js`. */
import { note, noise, glide, whoosh, pop, tone } from '../steps.js';
import { midiToFrequency } from '../music/theory.js';

const hz = midiToFrequency;
const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);
/** 0 at eight in the morning and at eight in the evening, 1 at two: the height of the sun on its arc. */
export const sunHeight = (tick = 0) => Math.sin(Math.PI * Math.min(1, Math.max(0, tick / 1200)));
const hearts = (count = 1) => Math.min(7, Math.max(1, Math.round(count)));

export const PARK_SOUNDS = {
  // A balloon comes up: rubber, and a little rise. It is a notice, never an alarm.
  balloon: {
    trim: 0.75, target: -26, limits: [0.8, 0.03, 0.45], gap: 0.4,
    plan: (k, rng) => [
      glide(0, 0.18, around(rng, 380), 620, 0.06, 'triangle'),
      glide(0.16, 0.24, around(rng, 620), 520, 0.05, 'sine'),
      note('kalimba', k(4), 0.3, 0.14, 0.24, rng),
    ],
  },
  // A tap on it: it pops, and the day turns back.
  balloonTap: {
    telling: true, trim: 1.45, target: -21, limits: [1.3, 0.1, 0.75], dip: [0.6, 1],
    plan: (k, rng) => [
      pop(0, 900, 0.18),
      noise(0, 0.03, 2800, 0.45),
      whoosh(0.08, 0.5, 2600, 800, 0.2),
      ...[5, 3, 1].map((s, n) => note('bell', k(s), 0.14 + n * 0.1, 0.25, 0.22, rng)),
    ],
  },
  // The sun under a finger: soft, high when it stands high, low at the ends of the day. `at`: the tick.
  sun: {
    forms: [{ at: 0 }, { at: 300 }, { at: 600 }, { at: 900 }, { at: 1200 }], gap: 0.1,
    trim: 1.1, target: -31, limits: [0.45, 0.01, 0.25],
    plan: (k, rng, { at } = {}) => {
      const step = Math.round(sunHeight(at) * 7);
      return [
        tone(0, 0.22, hz(k(step)), hz(k(step)), 0.06, 'sine', 0.03),
        tone(0.004, 0.18, hz(k(step + 5)), hz(k(step + 5)), 0.016, 'triangle', 0.04),
      ];
    },
  },
  // A heart arrives: two warm notes; many after one another climb.
  heart: {
    by: 'count', forms: [{ count: 1 }, { count: 3 }, { count: 7 }], trim: 0.89, target: -24, limits: [1.2, 0.05, 0.6],
    plan: (k, rng, { count } = {}) => {
      const step = hearts(count) - 1;
      return [
        note('marimba', k(step), 0, 0.14, 0.32, rng),
        note('bell', k(step + 2), 0.09, 0.3, 0.22, rng),
      ];
    },
  },
  // The clouds blow away from a new part of the island: wind, then light.
  cloud: {
    telling: true, trim: 1.47, target: -19, limits: [3, 0.1, 0.75], dip: [0.45, 2.4],
    plan: (k, rng) => [
      whoosh(0, 1.3, 500, 2600, 0.3, 0.7),
      whoosh(0.5, 1.2, 1800, 900, 0.2, 0.8),
      ...[0, 2, 4, 5, 7].map((s, n) => note('bell', k(s), 0.9 + n * 0.16, 0.4, 0.26, rng)),
      note('marimba', k(0, -1), 1.7, 0.8, 0.3, rng),
    ],
  },
  // A regular guest waves at the gate: "hello".
  guest: {
    telling: true, trim: 0.72, target: -23, limits: [1.1, 0.05, 0.6], dip: [0.6, 0.8],
    plan: (k, rng) => [
      note('kalimba', k(2), 0, 0.16, 0.34, rng),
      note('kalimba', k(4), 0.18, 0.3, 0.34, rng),
      tone(0.01, 0.16, hz(k(2, -1)), hz(k(4, -1)), 0.04, 'triangle', 0.03),
    ],
  },
  // A wish comes true: glass-bright sparks over a warm note.
  wish: {
    telling: true, trim: 1.21, target: -19, limits: [2.2, 0.1, 0.75], dip: [0.5, 1.4],
    plan: (k, rng) => [
      ...[0, 2, 3, 5, 7].map((s, n) => note('bell', k(s), n * 0.11, 0.3, 0.3, rng)),
      ...[0, 2, 4].map((n) => noise(0.06 + n * 0.11, 0.07, 4800, 0.09)),
      note('marimba', k(0, -1), 0.55, 0.5, 0.36, rng),
    ],
  },
  // A small firework: a soft rise and a handful of sparks. No bang.
  firework: {
    trim: 1.19, target: -25, limits: [1.8, 0.02, 0.5], gap: 0.25,
    plan: (k, rng) => [
      glide(0, 0.45, around(rng, 600), 1500, 0.025, 'sine'),
      whoosh(0.46, 0.5, around(rng, 1900), 1000, 0.22, 0.8),
      ...[0, 1, 2, 3, 4, 5].map((i) => noise(0.55 + i * 0.09 + rng() * 0.05, 0.02, around(rng, 3600, 0.3), 0.22)),
    ],
  },
};
