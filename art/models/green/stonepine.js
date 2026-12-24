/** @file A stone pine: a tall bare reddish stem that leans, and a flat dark crown like an umbrella, with cones. Evergreen. */
import { group, mesh, rod, tube } from '../../kit/index.js';
import { TAU, bed, jitter, puff, seeded, sprigs, treePoints } from './leaf.js';

const BARK = '#9e5c3a';
/** Its own dark greens: an evergreen keeps them in every season. */
const needles = (h) => (h > 2.3 ? '#5fa84c' : h < 2.08 ? '#3f7a5c' : '#3f8f47');

function make(seed) {
  const rnd = seeded(seed);
  const turn = rnd() * TAU;
  const crowns = [
    [[0.08, 2.3, 0], 0.5],
    ...Array.from({ length: 5 }, (_, i) => {
      const a = turn + (i / 5) * TAU + jitter(rnd, 0.2);
      return [[0.08 + Math.sin(a) * 0.52, 2.1 + jitter(rnd, 0.07), Math.cos(a) * 0.52], 0.3 + rnd() * 0.05];
    }),
  ];
  const stem = tube({
    path: [[-0.02, 0, 0], [-0.13, 0.8, 0], [0.08, 1.85, 0]],
    steps: 12, ring: 8, radius: (t) => 0.11 - 0.045 * t, color: (t, th, out) => out.set(BARK),
  });
  return group(
    mesh([
      stem,
      ...crowns.slice(1).map(([c]) => rod([[0.02, 1.6, 0], [c[0] * 0.5, 1.92, c[2] * 0.5], [c[0], c[1] - 0.06, c[2]]], 0.035, BARK, 6)),
      ...bed(0.17, rnd, 3),
    ]),
    mesh(crowns.flatMap(([c, r]) => [
      puff(c, [r, r * 0.42, r], needles(c[1])),
      ...sprigs(c, [r, r * 0.44, r], 20, 0.075, rnd, needles),
    ])),
    mesh([[0.45, 2.0, 0.42], [-0.2, 1.98, 0.5], [0.6, 1.96, -0.1]].map((p) => puff(p, [0.06, 0.085, 0.06], '#8a5a34', [8, 6]))),
  );
}

export default {
  name: 'stonepine',
  set: 'common',
  casts: true,
  frames: {
    e: () => group(make(1), ...treePoints([2.18, 0.8, 0.34])),
  },
};
