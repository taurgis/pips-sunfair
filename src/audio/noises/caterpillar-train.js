// The caterpillar train: small wheels that rattle over the joints, wagon after wagon.
import { noise, whoosh, tone } from '../steps.js';

export const caterpillarTrain = {
  level: 3.0,
  period: 1.8,
  plan: (rng) => [
    whoosh(0, 1.8, 600, 700, 0.12, 0.9),
    ...[0, 0.11, 0.22, 0.33].flatMap((at) => [
      noise(at, 0.035, 1500 + rng() * 300, 0.26),
      tone(at + 0.01, 0.05, 300 + rng() * 30, 210, 0.04),
      noise(at + 0.9, 0.03, 1300 + rng() * 300, 0.2),
    ]),
  ],
};
