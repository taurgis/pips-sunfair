// The Moonflower: big petals that brush along each other, a low hum from the stalk that lifts the heart, a firefly
// that ticks like glass, and now and then the flutter of the hawkmoth.
import { glide, noise, tone, whoosh } from '../steps.js';

export const moonflower = {
  level: 2.2,
  period: 3.2,
  plan: (rng) => [
    whoosh(rng() * 0.2, 1.1, 700, 1300, 0.11, 0.7),
    whoosh(1.6 + rng() * 0.2, 1.0, 1200, 650, 0.09, 0.7),
    glide(0.5 + rng() * 0.3, 1.2, 196, 220, 0.035),
    tone(0.9 + rng() * 0.6, 0.16, 2100, 2350, 0.018, 'sine', 0.01),
    tone(2.3 + rng() * 0.5, 0.14, 2600, 2450, 0.014, 'sine', 0.01),
    ...(rng() < 0.2 ? Array.from({ length: 6 }, (_, i) => noise(2.0 + i * 0.07, 0.04, 800, 0.03)) : []),
  ],
};
