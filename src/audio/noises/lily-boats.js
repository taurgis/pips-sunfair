// The lily boats: water that laps softly at the leaf, and now and then three notes of a little harp.
import { whoosh, tone, bubbles } from '../steps.js';

/** E, G, A, C and D. */
const HARP = [659, 784, 880, 1047, 1175];

export const lilyBoats = {
  level: 2.5,
  period: 3.4,
  plan: (rng) => {
    const first = Math.floor(rng() * 3);
    return [
      whoosh(rng() * 0.3, 0.9, 700, 1300, 0.11, 0.8),
      whoosh(1.8 + rng() * 0.3, 0.8, 1200, 700, 0.09, 0.8),
      ...bubbles(rng, { at: 0.9 + rng() * 0.4, count: 2, gap: 0.12, freq: 560, peak: 0.022 }),
      ...(rng() < 0.45 ? [0, 1, 2].map((i) => tone(2.3 + i * 0.17, 0.7, HARP[first + i], HARP[first + i], 0.022, 'triangle', 0.006)) : []),
    ];
  },
};
