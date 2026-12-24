/** @file A rose bush: dark leaves and full roses on short stems, red in one version and pink in the other. */
import { mesh, rod } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded, sprigs } from './leaf.js';

/** A rose seen from above and the side: a cup, a ring of petals and a dark heart that turns. */
function rose(c, [petal, deep]) {
  return [
    puff(c, [0.075, 0.06, 0.075], petal, [8, 6]),
    ...Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * TAU + c[0] * 9;
      return dot([c[0] + Math.sin(a) * 0.062, c[1] + 0.012, c[2] + Math.cos(a) * 0.062], [0.042, 0.03, 0.042], petal);
    }),
    dot([c[0] + 0.012, c[1] + 0.058, c[2] + 0.012], [0.036, 0.022, 0.036], deep),
  ];
}

function make(seed, colours) {
  const rnd = seeded(seed);
  const heads = Array.from({ length: 8 }, (_, i) => {
    const a = i * 2.39996 + seed;
    const far = 0.1 + 0.24 * Math.sqrt((i + 0.5) / 8);
    return [Math.sin(a) * far, 0.64 - far * 0.7 + jitter(rnd, 0.05), Math.cos(a) * far];
  });
  return mesh([
    ...[[0, 0.28, 0], [0.19, 0.2, 0.08], [-0.17, 0.18, 0.1], [0.02, 0.18, -0.18]].flatMap((c, i) => [
      puff(c, [0.2, 0.16, 0.2], '#3f8f47'),
      ...sprigs(c, [0.21, 0.17, 0.21], 11, 0.05, rnd, () => (i % 2 ? '#4d9a3f' : '#3f7a5c')),
    ]),
    ...heads.map((h) => rod([[h[0] * 0.5, 0.2, h[2] * 0.5], [h[0] * 0.85, h[1] - 0.1, h[2] * 0.85], h], 0.012, '#4d9a3f', 4)),
    ...heads.flatMap((h) => rose(h, colours)),
  ]);
}

export default {
  name: 'rose',
  set: 'common',
  frames: {
    e: () => make(3, ['#ff5a4a', '#c9485f']),
    e1: () => make(8, ['#ff9dbb', '#ff7a9d']),
  },
};
