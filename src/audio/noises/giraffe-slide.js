// The giraffe slide: somebody swishes down, with a soft slide whistle that follows: a fast slide whistles
// higher and shorter.
import { whoosh, glide, pop } from '../steps.js';
import { stretch } from './pace.js';

export const giraffeSlide = {
  level: 1.6,
  period: 3.4,
  paced: true,
  plan: (rng, speed = 1) => {
    const slow = stretch(speed);
    const pitch = 0.75 + 0.25 / slow;
    const top = (1000 + rng() * 200) * pitch;
    return [
      glide(0.2 * slow, 0.35 * slow, top * 0.8, top, 0.025, 'sine'),
      glide(0.55 * slow, 1.2 * slow, top, 420 * pitch, 0.045, 'sine'),
      whoosh(0.5 * slow, 1.3 * slow, 2300, 800, 0.14, 0.9),
      pop(1.85 * slow, 420, 0.06),
    ];
  },
};
