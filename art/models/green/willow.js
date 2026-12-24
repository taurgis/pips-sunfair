/** @file A weeping willow: a thick leaning stem, a round head and curtains of thin twigs that hang down to above a visitor's head. */
import { group, mesh, rod, tube } from '../../kit/index.js';
import { TAU, bed, dot, jitter, leafAt, puff, seeded, sprigs, treePoints } from './leaf.js';

const BARK = '#94643f';
const colour = (i) => leafAt(i % 3 === 0 ? 3 : i % 3 === 1 ? 1.5 : 0, 1, 2);

/** One hanging twig from the head: a string of long narrow leaves that grow smaller towards the tip. */
function twig(a, from, low, far, i) {
  const at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const leaves = Math.round((from - low) / 0.085);
  return Array.from({ length: leaves }, (_, k) => {
    const t = (k + 1) / leaves;
    const r = far * (0.72 + 0.28 * Math.sqrt(t)) + (k % 2 ? 0.018 : -0.018);
    const wide = 0.052 - 0.022 * t;
    return dot(at(r, from - (from - low) * t), [wide, 0.085, wide], colour(i + (k >> 1)), [0, a, k % 2 ? 0.25 : -0.25]);
  });
}

function make(seed) {
  const rnd = seeded(seed);
  const head = [0.06, 1.75, 0];
  const stem = tube({
    path: [[-0.04, 0, 0], [0.09, 0.6, 0], [0.04, 1.5, 0]],
    steps: 10, ring: 9, radius: (t) => 0.13 - 0.05 * t, color: (t, th, out) => out.set(BARK),
  });
  const twigs = Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * TAU + jitter(rnd, 0.09);
    // shorter in front, so that the stem shows through a parting
    const front = Math.cos(a - TAU / 8);
    const low = (front > 0.88 ? 1.3 : 0.72) + rnd() * 0.3;
    return twig(a, 1.9 + jitter(rnd, 0.1), low, 0.56 + (i % 3) * 0.095 + jitter(rnd, 0.03), i);
  }).flat();
  return group(
    mesh([stem, rod([[0.06, 1, 0], [-0.3, 1.5, 0.1], [-0.4, 1.75, 0.12]], 0.05, BARK, 6), ...bed(0.19, rnd)]),
    mesh([
      puff(head, [0.62, 0.38, 0.62], leafAt(1.5, 1, 2), [16, 11]),
      puff([head[0] + 0.05, 2.02, 0], [0.4, 0.28, 0.4], leafAt(2.2, 1, 2)),
      ...sprigs(head, [0.63, 0.4, 0.63], 34, 0.08, rnd, (h) => leafAt(h, 1.66, 1.95)),
      ...sprigs([head[0] + 0.05, 2.02, 0], [0.4, 0.28, 0.4], 12, 0.08, rnd, () => leafAt(3, 1, 2)),
      ...twigs,
    ]),
  );
}

export default {
  name: 'willow',
  set: 'common',
  casts: true,
  frames: {
    e: () => group(make(6), ...treePoints([1.6, 0.74, 0.62])),
  },
};
