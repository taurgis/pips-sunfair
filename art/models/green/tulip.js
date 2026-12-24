/** @file A bed of tulips in two or three colours. Each version is planted in other colours. */
import { cone, cyl, floor, group, mesh } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded } from './leaf.js';

/** A closed cup with three tips, on a straight stem with a long leaf. */
function tulip([x, z], tall, colour, rnd) {
  const lean = jitter(rnd, 0.025);
  const top = [x + lean, tall, z];
  return [
    cyl(0.014, 0.017, tall, '#4d9a3f', [x + lean / 2, tall / 2, z], 5),
    puff([top[0], top[1] + 0.03, z], [0.055, 0.07, 0.055], colour, [8, 6]),
    ...[0, 1, 2].map((k) => {
      const a = (k / 3) * TAU + rnd();
      return cone(0.03, 0.07, colour, [top[0] + Math.sin(a) * 0.028, tall + 0.1, z + Math.cos(a) * 0.028], 5);
    }),
    dot([x + 0.045, tall * 0.35, z + 0.02], [0.028, 0.12, 0.05], '#6cc35a', [0.2, rnd() * TAU, -0.35]),
  ];
}

const PLACES = [[-0.22, -0.1], [0.02, -0.21], [0.23, -0.08], [-0.09, 0.03], [0.13, 0.11], [-0.24, 0.16], [0.0, 0.24]];

function make(seed, colours) {
  const rnd = seeded(seed);
  return group(
    floor(mesh([puff([0, -0.02, 0], [0.36, 0.05, 0.34], '#8f5a34', [16, 5])])),
    mesh(PLACES.flatMap(([x, z], i) => tulip([x + jitter(rnd, 0.025), z + jitter(rnd, 0.025)], 0.25 + rnd() * 0.12, colours[i % colours.length], rnd))),
  );
}

export default {
  name: 'tulip',
  set: 'common',
  frames: {
    e: () => make(2, ['#ff5a4a', '#ffd23e']),
    e1: () => make(5, ['#ff7a9d', '#c79bf0', '#ffd9e4']),
    e2: () => make(9, ['#ff8f3e', '#fff8ea']),
  },
};
