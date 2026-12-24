/** @file Three toadstools of three sizes, red with white dots or brown. */
import { cyl, mesh } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded } from './leaf.js';

function stool([x, z], tall, r, cap, rnd) {
  return [
    cyl(r * 0.26, r * 0.36, tall, '#fff3dc', [x, tall / 2, z], 9),
    cyl(r * 0.8, r * 0.55, r * 0.2, '#f0e7d0', [x, tall - r * 0.02, z], 14),
    puff([x, tall + r * 0.22, z], [r, r * 0.62, r], cap, [14, 9]),
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * TAU + rnd();
      const far = i ? 0.62 + jitter(rnd, 0.1) : 0;
      return dot([x + Math.sin(a) * r * far, tall + r * (0.82 - 0.36 * far), z + Math.cos(a) * r * far], [r * 0.14, r * 0.07, r * 0.14], '#ffffff');
    }),
  ];
}

function make(seed, cap) {
  const rnd = seeded(seed);
  return mesh([
    ...stool([-0.08, -0.08], 0.38 + jitter(rnd, 0.04), 0.25, cap, rnd),
    ...stool([0.24, 0.08], 0.21 + jitter(rnd, 0.03), 0.15, cap, rnd),
    ...stool([-0.14, 0.24], 0.11, 0.1, cap, rnd),
    ...Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU;
      return dot([Math.sin(a) * 0.32, 0.05, Math.cos(a) * 0.3], [0.02, 0.08, 0.02], i % 2 ? '#6cc35a' : '#5fa84c', [0.3, a, 0]);
    }),
  ]);
}

export default {
  name: 'shroom',
  set: 'common',
  frames: {
    e: () => make(2, '#ff5a4a'),
    e1: () => make(9, '#c98f5a'),
  },
};
