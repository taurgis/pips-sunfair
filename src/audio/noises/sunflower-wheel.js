// The great wheel: a slow hum, and a click each time a gondola passes the bottom.
import { noise, glide, tone } from '../steps.js';

export const sunflowerWheel = {
  level: 3.0,
  period: 3,
  plan: (rng) => [
    glide(0, 3.1, 196, 207, 0.03, 'triangle'),
    glide(0.02, 3.1, 588, 615, 0.014, 'sine'),
    ...[0.1, 1.6].flatMap((at) => [
      noise(at, 0.02, 2100 + rng() * 200, 0.22),
      tone(at + 0.005, 0.07, 1180, 800, 0.05),
    ]),
  ],
};
