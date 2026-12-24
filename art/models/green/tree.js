/** @file An apple tree: a short stem that forks low, a broad round crown and red apples. Each version grew a little differently. */
import { group, mesh, rod, tube } from '../../kit/index.js';
import { TAU, bed, dot, jitter, leafAt, puff, seeded, sprigs, treePoints } from './leaf.js';

const BARK = '#8f5a34';
const limb = (to, r = 0.055) => rod([[0, 0.62, 0], [to[0] * 0.55, (0.62 + to[1]) / 2 + 0.08, to[2] * 0.55], to], r, BARK, 6);

function make(seed) {
  const rnd = seeded(seed);
  const turn = rnd() * TAU;
  // five clumps round and two on top
  const clumps = [
    ...Array.from({ length: 5 }, (_, i) => {
      const a = turn + (i / 5) * TAU + jitter(rnd, 0.25);
      return [[Math.sin(a) * 0.44, 1.32 + jitter(rnd, 0.13), Math.cos(a) * 0.44], 0.33 + rnd() * 0.07];
    }),
    [[jitter(rnd, 0.12), 1.68 + jitter(rnd, 0.06), jitter(rnd, 0.12)], 0.45],
    [[jitter(rnd, 0.3), 1.45, jitter(rnd, 0.3)], 0.42],
  ];
  const stem = tube({
    path: [[0, 0, 0], [0.015, 0.35, 0], [0, 0.75, 0]],
    steps: 6, ring: 8, radius: (t) => 0.13 - 0.06 * Math.min(1, t * 1.6) + 0.02, color: (t, th, out) => out.set(BARK),
  });
  const apples = Array.from({ length: 11 }, (_, i) => {
    const a = -0.7 + (i % 6) * 0.55 + jitter(rnd, 0.25);
    const up = 1.14 + ((i * 5) % 11) * 0.06;
    const far = 0.76 - Math.max(0, up - 1.45) * 0.55;
    return puff([Math.sin(a) * far, up, Math.cos(a) * far], [0.062, 0.062, 0.062], '#ff5a4a', [8, 6]);
  });
  return group(
    mesh([
      stem,
      ...clumps.slice(0, 5).map(([c]) => limb([c[0] * 0.8, c[1] - 0.12, c[2] * 0.8])),
      ...bed(0.17, rnd),
    ]),
    mesh(clumps.flatMap(([c, r]) => [
      puff(c, [r, r * 0.8, r], leafAt(c[1], 1.3, 1.6)),
      ...sprigs(c, [r, r * 0.8, r], 16, 0.085, rnd, (h) => leafAt(h, 1.3, 1.72)),
    ])),
    mesh([...apples, dot([0.13, 0.06, 0.09], [0.05, 0.045, 0.05], '#ff5a4a')]),
  );
}

export default {
  name: 'tree',
  set: 'common',
  casts: true,
  frames: {
    e: () => group(make(3), ...treePoints([1.45, 0.72, 0.6])),
    e1: () => make(8),
  },
};
