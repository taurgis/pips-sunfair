/** @file A round bush of small leaves: with red berries, with white blossom, or with the park's own blossom colour. */
import { mesh, role } from '../../kit/index.js';
import { TAU, dot, jitter, leafAt, puff, seeded, sprigs } from './leaf.js';

function make(seed, fruit) {
  const rnd = seeded(seed);
  const turn = rnd() * TAU;
  const clumps = [
    [[jitter(rnd, 0.04), 0.3, jitter(rnd, 0.04)], 0.26],
    ...Array.from({ length: 4 }, (_, i) => {
      const a = turn + (i / 4) * TAU + jitter(rnd, 0.3);
      return [[Math.sin(a) * 0.24, 0.15 + rnd() * 0.05, Math.cos(a) * 0.24], 0.17 + rnd() * 0.03];
    }),
  ];
  return mesh([
    ...clumps.flatMap(([c, r]) => [
      puff(c, [r, r * 0.9, r], leafAt(c[1], 0.17, 0.27)),
      ...sprigs(c, [r, r * 0.9, r], 14, 0.055, rnd, (h) => leafAt(h, 0.2, 0.38)),
    ]),
    ...Array.from({ length: 11 }, (_, i) => {
      const a = -0.8 + (i % 6) * 0.6 + jitter(rnd, 0.3);
      const up = 0.22 + ((i * 4) % 11) * 0.027;
      const far = 0.4 - Math.max(0, up - 0.3) * 0.8;
      return dot([Math.sin(a) * far, up, Math.cos(a) * far], [0.04, 0.04, 0.04], fruit);
    }),
  ]);
}

export default {
  name: 'bush',
  set: 'common',
  frames: {
    e: () => make(2, '#ff5a4a'),
    e1: () => make(7, '#fff8ea'),
    e2: () => make(12, role('bloom')),
  },
};
