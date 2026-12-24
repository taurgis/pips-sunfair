/** @file A birch: two slim white stems with dark marks, and a light, open crown of small tufts that hang a little. */
import { group, mesh, tube } from '../../kit/index.js';
import { TAU, bed, dot, jitter, leafAt, puff, seeded, sprigs, treePoints } from './leaf.js';

const WHITE = '#f4ecd5';
const MARK = '#5b3a22';

/** A stem from the ground to `to`, thinner on the way up, with dark marks on the side that is seen. */
function stem(to, thick, rnd) {
  const mid = [to[0] * 0.25, to[1] * 0.55, to[2] * 0.25];
  const at = (t) => [0, 1, 2].map((k) => 2 * t * (1 - t) * mid[k] + t * t * to[k]);
  return [
    tube({ path: [[0, 0, 0], mid, to], steps: 8, ring: 7, radius: (t) => thick * (1 - 0.6 * t), color: (t, th, out) => out.set(WHITE) }),
    ...Array.from({ length: 6 }, (_, i) => {
      const t = 0.1 + i * 0.085 + jitter(rnd, 0.02);
      const [x, y, z] = at(t);
      const a = TAU / 8 + jitter(rnd, 0.9);
      const out = thick * (1 - 0.6 * t);
      return dot([x + Math.sin(a) * out, y, z + Math.cos(a) * out], [0.042, 0.017, 0.022], MARK, [0, a, 0]);
    }),
  ];
}

function make(seed) {
  const rnd = seeded(seed);
  const lean = jitter(rnd, 0.06);
  const tops = [[-0.17 + lean, 1.85, 0.05], [0.2 + lean, 2.25, -0.07]];
  const tufts = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    const a = i * 2.39996 + seed;
    const wide = 0.44 * Math.sin(Math.PI * (0.16 + 0.76 * t)) + jitter(rnd, 0.05);
    return [[lean + Math.sin(a) * wide, 1.14 + t * 1.3 + jitter(rnd, 0.07), Math.cos(a) * wide], 0.15 + rnd() * 0.05];
  });
  return group(
    mesh([...stem(tops[0], 0.066, rnd), ...stem(tops[1], 0.078, rnd), ...bed(0.17, rnd)]),
    mesh([
      ...tufts.flatMap(([c, r]) => [
        puff(c, [r, r * 0.85, r], leafAt(c[1], 1.45, 2.05), [9, 7]),
        ...sprigs(c, [r, r, r], 9, 0.06, rnd, (h) => leafAt(h, 1.35, 1.95)),
      ]),
      // twigs that hang from the lower tufts, a few leaves each
      ...tufts.filter((_, i) => i % 3 === 0).flatMap(([c, r], i) => [0.1, 0.19, 0.27].map((drop, k) =>
        dot([c[0] * 1.12 + 0.03 + k * 0.012, c[1] - r - drop + 0.06, c[2] * 1.12 + 0.03], [0.045 - k * 0.007, 0.065, 0.045 - k * 0.007],
          leafAt((i + k) % 2 ? 1 : 1.7, 1.35, 1.95)))),
    ]),
  );
}

export default {
  name: 'tree2',
  set: 'common',
  casts: true,
  frames: {
    e: () => group(make(2), ...treePoints([1.8, 0.45, 0.65])),
    e1: () => make(5),
  },
};
