/** @file A hydrangea: a low mound of broad leaves with big round heads of many small flowers, blue or lilac and pink. */
import { mesh } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded, sprigs } from './leaf.js';

function head(c, [body, light]) {
  return [
    puff(c, [0.13, 0.11, 0.13], body, [9, 7]),
    ...Array.from({ length: 13 }, (_, i) => {
      const up = 1 - (1.1 * (i + 0.5)) / 13;
      const flat = Math.sqrt(1 - up * up);
      const a = i * 2.39996;
      const p = [c[0] + Math.sin(a) * flat * 0.135, c[1] + up * 0.115, c[2] + Math.cos(a) * flat * 0.135];
      return dot(p, [0.04, 0.032, 0.04], i % 3 ? body : light, [jitter(() => 0.5, 0.3), a, 0]);
    }),
  ];
}

function make(seed, colours) {
  const rnd = seeded(seed);
  const turn = rnd() * TAU;
  const heads = [
    [0, 0.53, 0],
    ...Array.from({ length: 5 }, (_, i) => {
      const a = turn + (i / 5) * TAU;
      return [Math.sin(a) * 0.27, 0.32 + rnd() * 0.1, Math.cos(a) * 0.27];
    }),
  ];
  return mesh([
    puff([0, 0.2, 0], [0.3, 0.22, 0.3], '#3f8f47', [14, 9]),
    ...sprigs([0, 0.18, 0], [0.36, 0.2, 0.36], 26, 0.085, rnd, (h) => (h > 0.24 ? '#5fa84c' : '#3f8f47')),
    ...heads.flatMap((h, i) => head(h, colours[i % colours.length])),
  ]);
}

export default {
  name: 'hydrangea',
  set: 'common',
  frames: {
    e: () => make(1, [['#5fb7e8', '#8bd3f5'], ['#6fd0f0', '#c6eefb']]),
    e1: () => make(6, [['#c79bf0', '#a9adf0'], ['#ff9dbb', '#ffc3d0']]),
  },
};
