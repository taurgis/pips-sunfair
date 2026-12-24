// The teacups: spoons that tinkle against china, never on the same beat twice, over a slow swirl.
import { whoosh, tone } from '../steps.js';

export const teacups = {
  level: 4.2,
  period: 2.2,
  plan: (rng) => [
    whoosh(0, 2.2, 500, 620, 0.09, 1),
    ...Array.from({ length: 4 }, (_, i) => {
      const at = i * 0.52 + rng() * 0.25;
      const freq = 2100 + Math.floor(rng() * 5) * 240;
      return [tone(at, 0.14, freq, freq, 0.028, 'sine', 0.003), tone(at + 0.004, 0.07, freq * 2.7, freq * 2.7, 0.008, 'sine', 0.003)];
    }).flat(),
  ],
};
