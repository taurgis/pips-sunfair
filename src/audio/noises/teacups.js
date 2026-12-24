// The teacups: spoons that tinkle against china, never on the same beat twice, over a slow swirl. The faster
// the cups turn, the faster the spoons.
import { whoosh, tone } from '../steps.js';
import { stretch } from './pace.js';

export const teacups = {
  level: 4.2,
  period: 2.2,
  paced: true,
  plan: (rng, speed = 1) => {
    const slow = stretch(speed);
    return [
      whoosh(0, 2.2 * slow, 500, 620, 0.09, 1),
      ...Array.from({ length: 4 }, (_, i) => {
        const at = (i * 0.52 + rng() * 0.25) * slow;
        const freq = 2100 + Math.floor(rng() * 5) * 240;
        return [tone(at, 0.14, freq, freq, 0.028, 'sine', 0.003), tone(at + 0.004, 0.07, freq * 2.7, freq * 2.7, 0.008, 'sine', 0.003)];
      }).flat(),
    ];
  },
};
