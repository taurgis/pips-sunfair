// The giraffe slide: somebody swishes down, with a soft slide whistle that follows.
import { whoosh, glide, pop } from '../steps.js';

export const giraffeSlide = {
  level: 1.6,
  period: 3.4,
  plan: (rng) => {
    const top = 1000 + rng() * 200;
    return [
      glide(0.2, 0.35, top * 0.8, top, 0.025, 'sine'),
      glide(0.55, 1.2, top, 420, 0.045, 'sine'),
      whoosh(0.5, 1.3, 2300, 800, 0.14, 0.9),
      pop(1.85, 420, 0.06),
    ];
  },
};
