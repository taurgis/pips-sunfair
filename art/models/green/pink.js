/** @file A Japanese cherry: boughs that spread upward like a vase, and flat clouds of blossom, with petals on the grass. */
import { floor, group, mesh, role, rod, tube } from '../../kit/index.js';
import { TAU, bed, dot, jitter, puff, seeded, treePoints } from './leaf.js';

const BARK = '#6f4122';
const LIGHT = role('bloom', 'light'), BLOOM = role('bloom'), DEEP = role('bloom', 'dark');

/** A flat cloud of blossom with small flowers all over its top and its near edge. */
function cloud(c, r, colour, rnd) {
  const flowers = Array.from({ length: 16 }, (_, i) => {
    const t = (i + 0.5) / 16;
    const up = 1 - 1.1 * t;
    const flat = Math.sqrt(1 - up * up);
    const a = i * 2.39996 + rnd();
    const p = [c[0] + Math.sin(a) * flat * r, c[1] + up * r * 0.55, c[2] + Math.cos(a) * flat * r];
    return dot(p, [0.062, 0.05, 0.062], i % 8 === 0 ? '#ffd9e4' : up > 0.45 ? LIGHT : up < 0.05 ? DEEP : BLOOM);
  });
  return [puff(c, [r, r * 0.52, r], colour), ...flowers];
}

function make(seed) {
  const rnd = seeded(seed);
  const turn = rnd() * TAU;
  const ends = Array.from({ length: 5 }, (_, i) => {
    const a = turn + (i / 5) * TAU + jitter(rnd, 0.2);
    const far = 0.56 + jitter(rnd, 0.08);
    return [Math.sin(a) * far, 1.3 + jitter(rnd, 0.12), Math.cos(a) * far];
  });
  const boughs = ends.map((end) => rod([[0, 0.4, 0], [end[0] * 0.3, 0.92, end[2] * 0.3], end], 0.045, BARK, 7));
  const petals = Array.from({ length: 16 }, () => {
    const a = rnd() * TAU, far = 0.2 + rnd() * 0.36;
    return dot([Math.sin(a) * far, 0.012, Math.cos(a) * far], [0.04, 0.008, 0.032], rnd() < 0.5 ? LIGHT : BLOOM, [0, a, 0]);
  });
  return group(
    mesh([
      tube({ path: [[0, 0, 0], [0, 0.25, 0], [0, 0.5, 0]], steps: 5, ring: 9, radius: (t) => 0.125 - 0.04 * t, color: (t, th, out) => out.set(BARK) }),
      ...boughs,
      ...bed(0.17, rnd, 3),
    ]),
    floor(mesh(petals)),
    mesh([
      ...ends.flatMap((end, i) => cloud([end[0], end[1] + 0.09, end[2]], 0.34 + jitter(rnd, 0.04), i % 2 ? BLOOM : LIGHT, rnd)),
      ...cloud([jitter(rnd, 0.1), 1.66, jitter(rnd, 0.1)], 0.42, BLOOM, rnd),
    ]),
  );
}

export default {
  name: 'pink',
  set: 'common',
  casts: true,
  frames: {
    e: () => group(make(4), ...treePoints([1.4, 0.72, 0.42])),
    e1: () => make(11),
  },
};
