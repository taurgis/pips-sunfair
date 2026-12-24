/** @file A shrub clipped into a spiral, in a clay pot: the showpiece of a garden. */
import { cone, cyl, group, mesh, role, topPoint, tube } from '../../kit/index.js';
import { TAU, dot, puff } from './leaf.js';

const coil = () =>
  Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    const a = t * TAU * 3.2;
    const far = 0.23 * (1 - t) + 0.035;
    return [Math.sin(a) * far, 0.36 + t * 0.8, Math.cos(a) * far];
  });

const shrub = () =>
  group(
    mesh([
      cyl(0.19, 0.14, 0.24, '#c9803f', [0, 0.12, 0], 16),
      cyl(0.215, 0.215, 0.05, '#d97a42', [0, 0.25, 0], 16),
      cone(0.11, 0.9, role('leaf', 'dark'), [0, 0.7, 0], 10),
    ]),
    mesh([
      tube({ path: coil(), steps: 70, ring: 7, radius: (t) => 0.095 * (1 - t) + 0.035, color: role('leaf') }),
      ...coil().filter((_, i) => i % 2).map((p, i) => dot([p[0] * 1.2, p[1] + 0.03, p[2] * 1.2], [0.035, 0.03, 0.035], role('leaf', i % 3 ? 'light' : 'base'))),
      puff([0, 1.2, 0], [0.08, 0.08, 0.08], role('leaf', 'light'), [8, 6]),
    ]),
    topPoint(0, 1.28, 0, 0.15),
  );

function make() {
  const thing = shrub();
  thing.scale.setScalar(1.15);
  return group(thing);
}

export default {
  name: 'topiary',
  set: 'common',
  frames: { e: make },
};
