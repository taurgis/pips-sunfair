/** @file A spruce: a pointed tree of boughs in tiers that droop at their tips, with cones near the top. Evergreen. */
import { cone, cyl, group, mesh } from '../../kit/index.js';
import { TAU, bed, dot, jitter, puff, seeded, treePoints } from './leaf.js';

/** [radius, height of its foot, height of its cone] for each tier, from the lowest. */
const TIERS = [[0.39, 0.3, 0.55], [0.36, 0.62, 0.52], [0.29, 0.94, 0.48], [0.22, 1.25, 0.44], [0.15, 1.56, 0.5]];

function tier([r, y, h], i, rnd) {
  const tips = 9 + (i < 2 ? 2 : 0);
  const turn = rnd() * TAU;
  return [
    cone(r * 0.9, h, i % 2 ? '#3f8f5a' : '#3f7a5c', [0, y + h / 2, 0], 14),
    ...Array.from({ length: tips }, (_, k) => {
      const a = turn + (k / tips) * TAU + jitter(rnd, 0.1);
      const at = (far, up) => [Math.sin(a) * far, up, Math.cos(a) * far];
      return [
        dot(at(r * 0.86, y + 0.04), [0.06, 0.035, 0.13], '#3f8f47', [0.45, a, 0]),
        dot(at(r * 0.56, y + h * 0.4), [0.045, 0.03, 0.085], i % 2 ? '#5fa84c' : '#3f8f5a', [0.6, a + 0.3, 0]),
      ];
    }).flat(),
  ];
}

function make(seed) {
  const rnd = seeded(seed);
  return group(
    mesh([cyl(0.07, 0.1, 0.36, '#8a5a34', [0, 0.18, 0], 9), ...bed(0.2, rnd)]),
    mesh(TIERS.flatMap((t, i) => tier(t, i, rnd))),
    mesh([
      dot([0, 2.09, 0], [0.04, 0.09, 0.04], '#3f8f47'),
      ...[[0.14, 1.5, 0.12], [0.2, 1.22, 0.14], [0.05, 1.2, 0.26]].map((p) => puff(p, [0.045, 0.09, 0.045], '#a8744d', [8, 6])),
    ]),
  );
}

export default {
  name: 'spruce',
  set: 'common',
  casts: true,
  frames: {
    e: () => group(make(9), ...treePoints([1.15, 0.36, 0.9])),
  },
};
