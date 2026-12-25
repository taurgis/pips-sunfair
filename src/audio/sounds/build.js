/** @file Building: hammering, a path that grows, taking away, paint. The form of a sound: see `ui.js`. */
import { note, noise, whoosh, pop, tone, bubbles } from '../steps.js';

const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);
const tiles = (count = 1) => Math.min(6, Math.max(1, Math.round(count)));

export const BUILD_SOUNDS = {
  // Something is put down: three blows of a hammer on wood, and there it is.
  build: {
    telling: true, trim: 1.23, target: -20, limits: [1.4, 0.1, 0.75], dip: [0.6, 0.9],
    plan: (k, rng) => [
      ...[0, 0.17, 0.34].flatMap((at, i) => [
        tone(at, 0.08, around(rng, 250 + i * 25, 0.05), 160, 0.14),
        noise(at, 0.025, around(rng, 2300), 0.4),
        tone(at + 0.002, 0.05, around(rng, 1100), 900, 0.05, 'triangle'),
      ]),
      note('marimba', k(2), 0.55, 0.2, 0.34, rng),
      note('bell', k(5), 0.62, 0.35, 0.2, rng),
    ],
  },
  // A path grows by itself: a small stone for every tile, up to six.
  path: {
    by: 'count', forms: [{ count: 1 }, { count: 3 }, { count: 6 }], trim: 1.72, target: -26, limits: [0.9, 0.03, 0.45],
    plan: (k, rng, { count } = {}) => {
      // One stone alone is a little louder, so that it is heard as well as six.
      const boost = tiles(count) === 1 ? 1.35 : 0.95;
      return Array.from({ length: tiles(count) }, (_, i) => [
        pop(i * 0.075, around(rng, 560 + i * 60, 0.05), 0.1 * boost),
        noise(i * 0.075, 0.03, around(rng, 1800), 0.22 * boost),
      ]).flat();
    },
  },
  // Water runs into what was drawn: a soft rush with bubbles in it, longer for a lake than for a puddle.
  water: {
    by: 'count', forms: [{ count: 2 }, { count: 12 }, { count: 40 }], trim: 1, target: -27, limits: [1.4, 0.03, 0.45],
    plan: (k, rng, { count = 1 } = {}) => {
      const long = 0.35 + Math.min(25, count) * 0.024;
      return [
        whoosh(0, long, around(rng, 500), 1300, 0.22, 0.8),
        whoosh(0.08, long, around(rng, 2100), 900, 0.08, 1.6),
        ...bubbles(rng, { at: 0.05, count: 3 + Math.round(long * 6), gap: long / 9, freq: around(rng, 520), peak: 0.07 }),
      ];
    },
  },
  // Taken away: a soft tumble of planks and a breath of dust.
  remove: {
    trim: 1.18, target: -24, limits: [0.9, 0.04, 0.6],
    plan: (k, rng) => [
      whoosh(0, 0.42, 1900, 600, 0.3, 0.9),
      ...[0, 0.07, 0.16, 0.26].map((at, i) => tone(at, 0.07, around(rng, 300 - i * 30), 150, 0.08 - i * 0.012)),
      noise(0.05, 0.05, around(rng, 1400), 0.2),
      noise(0.2, 0.04, around(rng, 1100), 0.14),
    ],
  },
  // A tent or a car gets another colour: two strokes of a wet brush.
  paint: {
    trim: 0.81, target: -27, limits: [0.8, 0.02, 0.5],
    plan: (k, rng) => [
      whoosh(0, 0.16, around(rng, 1400), 2600, 0.3, 1.4),
      whoosh(0.18, 0.18, around(rng, 2600), 1300, 0.26, 1.4),
      note('kalimba', k(3), 0.34, 0.1, 0.22, rng),
    ],
  },
};
