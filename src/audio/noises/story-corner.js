// The story corner: the creak of a board as somebody on the stage moves, a soft plop and, now and then, a little
// cheer from those who watch. No voice tells the story (docs/rides/story-corner.md).
import { glide, tone } from '../steps.js';
import { stretch } from './pace.js';

export const storyCorner = {
  level: 2.2,
  period: 6,
  paced: true,
  plan: (rng, speed = 1) => {
    const slow = stretch(speed);
    const creak = (at, freq) => tone(at * slow, 0.22, freq + rng() * 30, freq * 0.86, 0.025, 'sawtooth', 0.04);
    return [
      creak(0.4, 260),
      creak(2.1, 300),
      glide(3.4 * slow, 0.16, 420, 160, 0.05, 'sine'),
      ...(speed > 0.8 ? [glide(4.2, 0.5, 520 + rng() * 60, 760, 0.018, 'triangle')] : []),
    ];
  },
};
