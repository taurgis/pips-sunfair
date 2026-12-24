/** @file The round tree, narrow and tall. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, cyl, group, mesh, nub } from '../../kit/index.js';

function make() {
  const thing = mesh([
    cyl(0.09, 0.14, 1.0, '#a8744d', [0, 0.5, 0], 10),
    ball([0, 1.6, 0], [0.92, 0.6, 0.82], '#6cc35a', { seg: [16, 11] }),
    ball([-0.45, 1.4, 0.3], [0.5, 0.38, 0.45], '#5fb552', { seg: [9, 6] }),
    ball([0.5, 1.45, 0.25], [0.45, 0.36, 0.4], '#7acb66', { seg: [9, 6] }),
    ...[
      [0.3, 1.95, 0.45],
      [-0.3, 1.8, 0.62],
      [0.62, 1.55, 0.55],
      [-0.7, 1.55, 0.4],
    ].map((p) => nub(p, [0.07, 0.07, 0.07], '#ff6a55')),
  ]);
  thing.scale.set(0.8, 1.15, 0.8);
  return group(thing);
}

export default {
  name: 'tree2',
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
