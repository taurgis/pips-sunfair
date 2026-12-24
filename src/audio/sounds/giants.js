/**
 * @file The elephant: she wakes, trumpets and sprays. After the real animal: a slow deep breath with a
 * rumble that rises, a bright two-part trumpet, and water that falls like a shower. The form of a sound:
 * see `ui.js`. A phone cannot play a deep rumble, so each has its overtones too.
 */
import { noise, glide, whoosh, tone } from '../steps.js';

export const GIANT_SOUNDS = {
  // She wakes: a long yawn that goes up a little and far down.
  yawn: {
    telling: true, trim: 1.73, target: -22, limits: [3.6, 0.05, 0.7], dip: [0.45, 3],
    plan: () => [
      glide(0, 1.5, 150, 230, 0.07, 'sawtooth'),
      glide(1.45, 1.6, 230, 85, 0.08, 'sawtooth'),
      glide(0.02, 1.5, 450, 690, 0.02, 'triangle'),
      glide(1.47, 1.6, 690, 255, 0.022, 'triangle'),
      whoosh(0, 1.4, 500, 1100, 0.12, 0.8),
      whoosh(1.6, 1.5, 1100, 500, 0.1, 0.8),
    ],
  },
  // The trumpet: a swoop up, held, with a wobble of two close tones.
  trumpet: {
    telling: true, trim: 1.97, target: -21, limits: [1.8, 0.05, 0.75], dip: [0.45, 1.6],
    plan: () => [
      glide(0, 0.2, 320, 560, 0.05, 'sawtooth'),
      glide(0.18, 0.7, 575, 610, 0.07, 'sawtooth'),
      glide(0.21, 0.68, 588, 628, 0.045, 'sawtooth'),
      glide(0.82, 0.4, 610, 420, 0.035, 'sawtooth'),
      whoosh(0.1, 0.9, 1500, 2200, 0.1, 1),
    ],
  },
  // Water out of her trunk: a push of air, a long fall of drops.
  spray: {
    trim: 0.74, target: -23, limits: [2.4, 0.03, 0.6], gap: 1,
    plan: (k, rng) => [
      whoosh(0, 0.4, 900, 3400, 0.3, 0.8),
      whoosh(0.25, 1.3, 3400, 2200, 0.26, 0.6),
      ...Array.from({ length: 10 }, (_, i) => noise(0.8 + i * 0.1 + rng() * 0.06, 0.025, 2400 + rng() * 2400, 0.2 - i * 0.012)),
      tone(1.3, 0.06, 900, 1500, 0.02, 'sine', 0.01),
    ],
  },
};
