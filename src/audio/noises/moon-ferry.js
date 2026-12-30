// The Moon ferry: water that slaps at the hull, a soft clack over the joints, drips, and now and then its bell.
import { noise, whoosh, tone, bubbles } from '../steps.js';

export const moonFerry = {
  level: 2.2,
  period: 4,
  plan: (rng) => [
    whoosh(rng() * 0.2, 1, 500, 1100, 0.16, 0.8),
    whoosh(2 + rng() * 0.3, 0.9, 1000, 450, 0.12, 0.8),
    ...Array.from({ length: 4 }, (_, i) => noise(0.6 + i * 0.22 + rng() * 0.02, 0.035, 700 + rng() * 200, 0.12)),
    ...bubbles(rng, { at: 2.6 + rng() * 0.4, count: 3, gap: 0.16, freq: 480, peak: 0.025 }),
    ...(rng() < 0.3 ? [tone(1.6, 0.9, 784, 784, 0.03, 'triangle', 0.005), tone(1.95, 1, 587, 587, 0.028, 'triangle', 0.005)] : []),
  ],
};
