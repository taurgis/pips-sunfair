/** @file Three sunflowers of three heights, their faces to the child and to the morning. */
import { group, mesh, rod } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded } from './leaf.js';

/** Turned towards the child, who looks from the south. */
const FACE = TAU / 8;

function sunflower(x, z, tall, r, rnd) {
  const head = group(
    mesh([
      ...Array.from({ length: 13 }, (_, i) => {
        const a = (i / 13) * TAU;
        return dot([Math.sin(a) * r, Math.cos(a) * r, 0], [r * 0.3, r * 0.56, 0.03], i % 2 ? '#ffd23e' : '#ffd84d', [0, 0, -a]);
      }),
      puff([0, 0, 0.03], [r * 0.74, r * 0.74, 0.05], '#b45315', [12, 8]),
      puff([0, 0, 0.065], [r * 0.45, r * 0.45, 0.04], '#6f4122', [10, 7]),
    ]),
  );
  head.position.set(x, tall, z + 0.04);
  head.rotation.set(-0.3, FACE + jitter(rnd, 0.15), 0, 'YXZ');
  const leaves = [0.3, 0.52].map((t, i) => {
    const a = FACE + (i ? 1 : -1) * (1.4 + jitter(rnd, 0.3));
    return dot([x + Math.sin(a) * 0.055, tall * t, z + Math.cos(a) * 0.055], [0.05, 0.02, 0.08], '#5fa84c', [0.35, a, 0]);
  });
  return group(mesh([rod([[x, 0, z], [x + jitter(rnd, 0.04), tall * 0.55, z], [x, tall, z]], 0.026, '#4d9a3f', 6), ...leaves]), head);
}

function make(seed) {
  const rnd = seeded(seed);
  return group(
    sunflower(-0.08, -0.08, 1.18 + jitter(rnd, 0.08), 0.19, rnd),
    sunflower(0.09, -0.08, 0.82 + jitter(rnd, 0.08), 0.15, rnd),
    sunflower(-0.05, 0.08, 0.56 + jitter(rnd, 0.06), 0.11, rnd),
  );
}

export default {
  name: 'sun',
  set: 'common',
  frames: {
    e: () => make(1),
    e1: () => make(4),
  },
};
