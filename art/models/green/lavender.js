/** @file Lavender: a fan of thin grey-green stems with purple spikes. */
import { mesh, rod } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded } from './leaf.js';

const PURPLES = ['#6a6fc0', '#c79bf0', '#a9adf0'];

function make() {
  const rnd = seeded(5);
  const stems = Array.from({ length: 19 }, (_, i) => {
    const a = i * 2.39996;
    const out = 0.34 * Math.sqrt((i + 0.5) / 19);
    const top = [Math.sin(a) * out, 0.52 - out * 0.45 + jitter(rnd, 0.05), Math.cos(a) * out];
    const colour = PURPLES[i % 3];
    return [
      rod([[top[0] * 0.2, 0.04, top[2] * 0.2], [top[0] * 0.6, top[1] * 0.6, top[2] * 0.6], top], 0.011, '#7fb8a4', 4),
      ...[0, 1, 2].map((k) => {
        const wide = 0.034 - k * 0.006;
        return dot([top[0] * (1 + k * 0.05), top[1] + k * 0.055, top[2] * (1 + k * 0.05)], [wide, 0.035, wide], colour);
      }),
    ];
  }).flat();
  return mesh([
    puff([0, 0.07, 0], [0.24, 0.13, 0.24], '#7fb8a4', [12, 8]),
    ...Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * TAU;
      return dot([Math.sin(a) * 0.23, 0.09, Math.cos(a) * 0.23], [0.025, 0.1, 0.025], '#7cc7a0', [0.6, a, 0]);
    }),
    ...stems,
  ]);
}

export default {
  name: 'lavender',
  set: 'common',
  frames: { e: make },
};
