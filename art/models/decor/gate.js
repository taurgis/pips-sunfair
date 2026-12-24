/** @file The gate of the park. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { both, cone, cyl, glowing, mesh, nub, tube } from '../../kit/index.js';

const solid = (colour) => (t, th, out) => out.set(colour);

const make = () =>
  mesh([
    ...both((s) => cyl(0.2, 0.26, 2.0, '#fff3dc', [2.0 * s, 1.0, 0], 14)),
    ...both((s) => cone(0.42, 0.7, '#ff6a55', [2.0 * s, 2.35, 0], 14)),
    ...both((s) => nub([2.0 * s, 2.75, 0], [0.1, 0.1, 0.1], '#ffd23e')),
    tube({
      path: [
        [-2.0, 1.7, 0],
        [0, 2.35, 0],
        [2.0, 1.7, 0],
      ],
      steps: 16,
      ring: 8,
      radius: () => 0.2,
      color: solid('#ff8f7d'),
    }),
    ...[-1.4, -0.7, 0, 0.7, 1.4].map((x, i) =>
      nub([x, 2.25 - x * x * 0.13, 0.2], [0.12, 0.12, 0.05], glowing(['#ffd23e', '#5fc4ee', '#ffffff', '#8bd3a0', '#ffd23e'][i])),
    ),
  ]);

export default {
  name: 'gate',
  ride: { big: 6, keep: 900 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
