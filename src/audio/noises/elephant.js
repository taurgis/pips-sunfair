// The elephant, awake and carrying: a slow low rumble with its overtones, and a soft heavy step.
import { noise, glide, tone } from '../steps.js';

export const elephant = {
  level: 2.3,
  period: 3.2,
  plan: (rng) => [
    glide(0, 1.4, 130, 120 + rng() * 12, 0.05, 'sawtooth'),
    glide(0.05, 1.4, 650, 600, 0.02, 'triangle'),
    ...[0.2, 1.8].flatMap((at) => [tone(at, 0.14, 180, 80, 0.09), noise(at, 0.06, 900, 0.34)]),
  ],
};
