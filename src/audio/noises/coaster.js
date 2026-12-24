// A coaster heard from the park: a train that rumbles by, over the joints, then quiet for a while.
import { noise, whoosh } from '../steps.js';

export const coaster = {
  level: 1.8,
  period: 5,
  plan: (rng) => [
    whoosh(0, 1.2, 300, 900, 0.26, 0.9),
    whoosh(1, 1.4, 900, 300, 0.24, 0.9),
    ...Array.from({ length: 8 }, (_, i) => noise(0.4 + i * 0.13 + rng() * 0.02, 0.03, 1100 + rng() * 300, 0.2)),
  ],
};
