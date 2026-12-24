/** @file A patch of daisies: flat white or pink flowers with yellow hearts, low over a cushion of leaves. */
import { mesh } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded, sprigs } from './leaf.js';

/** A flower that looks up: a ring of petals and a heart. */
function daisy([x, y, z], petal) {
  return [
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * TAU + x * 7;
      return dot([x + Math.sin(a) * 0.048, y, z + Math.cos(a) * 0.048], [0.026, 0.012, 0.048], petal, [0, a, 0]);
    }),
    dot([x, y + 0.016, z], [0.033, 0.026, 0.033], '#ffb52e'),
  ];
}

function make(seed, petal) {
  const rnd = seeded(seed);
  const heads = Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.39996 + seed;
    const far = 0.34 * Math.sqrt((i + 0.4) / 11);
    return [Math.sin(a) * far, 0.25 - far * 0.3 + jitter(rnd, 0.035), Math.cos(a) * far];
  });
  return mesh([
    puff([0, 0.04, 0], [0.34, 0.11, 0.34], '#5fa84c', [14, 7]),
    ...sprigs([0, 0.04, 0], [0.36, 0.12, 0.36], 24, 0.055, rnd, () => (rnd() < 0.5 ? '#6cc35a' : '#4d9a3f')),
    ...heads.flatMap((h) => daisy(h, petal)),
  ]);
}

export default {
  name: 'daisies',
  set: 'common',
  frames: {
    e: () => make(2, '#ffffff'),
    e1: () => make(5, '#ff9dbb'),
  },
};
