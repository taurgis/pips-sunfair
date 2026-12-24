/** @file A group of grey stones with moss on top and grass in the cracks. */
import { mesh } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded, sprigs } from './leaf.js';

/** [middle, radii, grey] */
const SHAPES = [
  [
    [[-0.04, 0.19, -0.04], [0.31, 0.29, 0.27], '#b9c2c6'],
    [[0.25, 0.1, 0.13], [0.2, 0.15, 0.19], '#d3dadd'],
    [[-0.27, 0.08, 0.17], [0.15, 0.12, 0.14], '#aab6bd'],
  ],
  [
    [[-0.14, 0.14, -0.08], [0.26, 0.2, 0.25], '#aab6bd'],
    [[0.18, 0.2, -0.02], [0.2, 0.3, 0.19], '#b9c2c6'],
    [[0.03, 0.08, 0.23], [0.19, 0.12, 0.16], '#d3dadd'],
  ],
];

function make(k) {
  const rnd = seeded(k + 3);
  const [top] = SHAPES[k];
  return mesh([
    ...SHAPES[k].map(([c, r, grey]) => puff(c, r, grey, [8, 6])),
    ...sprigs([top[0][0], top[0][1] + 0.05, top[0][2]], [top[1][0] * 0.85, top[1][1] * 0.85, top[1][2] * 0.85], 9, 0.06, rnd,
      () => (rnd() < 0.5 ? '#8bc46a' : '#5fa84c')).slice(0, 5),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * TAU + jitter(rnd, 0.3);
      return dot([Math.sin(a) * 0.38, 0.05, Math.cos(a) * 0.36], [0.022, 0.09, 0.022], i % 2 ? '#6cc35a' : '#5fa84c', [0.25, a, 0]);
    }),
  ]);
}

export default {
  name: 'rock',
  set: 'common',
  frames: {
    e: () => make(0),
    e1: () => make(1),
  },
};
