/** @file The bin with eyes. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { INK, both, donut, group, mesh, nub } from '../../kit/index.js';

function make() {
  const thing = mesh([
    nub([0, 0.27, 0], [0.24, 0.28, 0.22], '#6cc35a'),
    donut(0.12, 0.035, '#3f8f47', [0, 0.36, 0.19], [0.15, 0, 0]),
    nub([0, 0.36, 0.17], [0.1, 0.09, 0.05], INK),
    ...both((s) => nub([0.1 * s, 0.56, 0.1], [0.06, 0.07, 0.05], '#ffffff')),
    ...both((s) => nub([0.1 * s, 0.57, 0.145], [0.028, 0.035, 0.02], INK)),
  ]);
  thing.scale.setScalar(1.12);
  return group(thing);
}

export default {
  name: 'bin',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
