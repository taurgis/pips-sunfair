// The chair swing: air rushing past as a ring of chairs goes by, and now and then the small ring of a chain.
// Who flies high calls out. Its waltz is the tune of the ride (audio/voices). One phrase is half a turn,
// 3.5 s at full speed (render/rides/chair-swing.js).
import { whoosh, glide, tone } from '../steps.js';
import { stretch } from './pace.js';

export const chairSwing = {
  level: 2.2,
  period: 3.5,
  paced: true,
  plan: (rng, speed = 1) => {
    const slow = stretch(speed);
    const chain = (at) => tone(at * slow, 0.12, 1900 + rng() * 300, 1700, 0.012, 'triangle');
    return [
      whoosh(0.05 * slow, 1.3 * slow, 420, 1300, 0.14, 0.8),
      whoosh(1.8 * slow, 1.3 * slow, 1200, 460, 0.12, 0.8),
      chain(0.9),
      chain(2.6),
      // Only out wide does anybody call out.
      ...(speed > 0.8 ? [glide(1.4, 0.6, 520 + rng() * 60, 780, 0.02, 'triangle')] : []),
    ];
  },
};
