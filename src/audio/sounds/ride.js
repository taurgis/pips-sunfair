/** @file Getting on, the bell of a train that leaves, and cheering. The form of a sound: see `ui.js`. */
import { note, noise, glide, whoosh, tone } from '../steps.js';
import { PARK_BPM } from '../music/tunes.js';

/** A sixteenth of the park's beat. */
const SIXTEENTH = 60 / PARK_BPM / 4;

export const RIDE_SOUNDS = {
  // The child gets on: the bar comes down with a click, and off we go.
  aboard: {
    telling: true, trim: 0.85, target: -23, limits: [1.2, 0.05, 0.7], dip: [0.6, 0.8],
    plan: (k, rng) => [
      tone(0, 0.07, 340, 190, 0.11),
      noise(0.005, 0.025, 2200, 0.35),
      noise(0.14, 0.03, 1600, 0.3),
      note('marimba', k(2), 0.3, 0.14, 0.3, rng),
      note('marimba', k(5), 0.42, 0.24, 0.3, rng),
    ],
  },
  // The Sun Clock strikes: six notes of the meadow's tune, then its little bird. On a half hour only the bird calls.
  chime: {
    trim: 1.1, target: -25, limits: [3.2, 0.03, 0.6], gap: 1.5, forms: [{}, { half: true }],
    plan: (k, rng, { half = false } = {}) => {
      const bird = half ? 0 : 2.5;
      // six of the notes of the first bar: the step on which each falls, and which of the five notes it is
      const six = [[0, 0], [2, 2], [6, 3], [8, 4], [13, 3], [15, 2]];
      return [
        ...(half ? [] : six.map(([step, i]) => note('bell', k(i), step * SIXTEENTH, 0.3, 0.24, rng))),
        ...[0, 0.36].flatMap((at) => [tone(bird + at, 0.09, 2100, 2700, 0.16), tone(bird + at + 0.12, 0.14, 2500, 1900, 0.14)]),
      ];
    },
  },
  // A small bell: the train leaves.
  bell: {
    trim: 0.78, target: -26, limits: [1.4, 0.03, 0.5], gap: 0.8,
    plan: (k, rng) => [
      note('bell', k(5), 0, 0.3, 0.3, rng),
      note('bell', k(5), 0.22, 0.4, 0.24, rng),
    ],
  },
  // "Whee!" from a few of them, one after the other.
  cheer: {
    trim: 2.12, target: -24, limits: [1.4, 0.03, 0.6], gap: 1.2,
    plan: (k, rng) => [
      ...[0, 0.09, 0.2].flatMap((at, i) => {
        const base = 620 + i * 140 + rng() * 80;
        return [
          glide(at, 0.24, base, base * 1.6, 0.05, 'triangle'),
          glide(at + 0.22, 0.4, base * 1.6, base * 1.15, 0.035, 'triangle'),
        ];
      }),
      whoosh(0.05, 0.7, 1600, 2600, 0.06, 0.8),
    ],
  },
};
