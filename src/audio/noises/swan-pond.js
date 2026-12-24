// The swan pond: paddling water, and now and then a real swan far away.
import { whoosh, tone, glide, bubbles } from '../steps.js';

export const swanPond = {
  level: 2.5,
  period: 2.6,
  plan: (rng) => [
    whoosh(rng() * 0.2, 0.8, 900, 1600, 0.14, 0.8),
    whoosh(1.3 + rng() * 0.2, 0.7, 1500, 800, 0.12, 0.8),
    ...bubbles(rng, { at: 0.4 + rng() * 0.4, count: 3, gap: 0.09, freq: 520, peak: 0.028 }),
    tone(1.7 + rng() * 0.3, 0.07, 640, 1000, 0.025, 'sine', 0.01),
    ...(rng() < 0.12 ? [glide(0.5, 0.35, 470, 440, 0.035, 'triangle'), glide(0.95, 0.5, 520, 420, 0.03, 'triangle')] : []),
  ],
};
