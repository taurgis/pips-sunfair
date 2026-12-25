// The swing boat: air rushing past each time the boat goes through the bottom, the creak of its rods at each
// turning point and, when it swings high, a small "ooh" from on board. One phrase is one swing there and back,
// 4.5 s at full speed (render/rides/swing-boat.js).
import { whoosh, glide, tone } from '../steps.js';
import { stretch } from './pace.js';

export const swingBoat = {
  level: 2.4,
  period: 4.5,
  paced: true,
  plan: (rng, speed = 1) => {
    const slow = stretch(speed);
    const creak = (at, freq) => tone(at * slow, 0.3, freq + rng() * 40, freq * 0.82, 0.03, 'sawtooth', 0.05);
    return [
      whoosh(0.1 * slow, 1 * slow, 300, 900, 0.18, 0.9),
      whoosh(2.35 * slow, 1 * slow, 300, 900, 0.18, 0.9),
      creak(1.2, 540),
      creak(3.45, 620),
      // Only high up does anybody call out.
      ...(speed > 0.8 ? [glide(3.3, 0.7, 480 + rng() * 40, 700, 0.022, 'triangle')] : []),
    ];
  },
};
