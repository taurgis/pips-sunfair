/** @file The toilet. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { both, box, group, mesh, nub } from '../../kit/index.js';

function make() {
  const thing = mesh([
    box(0.6, 0.86, 0.56, 0.06, '#f3d9a8', [0, 0.45, 0]),
    box(0.36, 0.62, 0.04, 0.02, '#c78d5c', [0, 0.36, 0.29]),
    ...both((s) => nub([0.045 * s, 0.52, 0.32], [0.06, 0.06, 0.02], '#ff7d8f')),
    nub([0, 0.46, 0.32], [0.05, 0.06, 0.02], '#ff7d8f'),
    box(0.76, 0.1, 0.72, 0.04, '#7fb8a4', [0, 0.92, 0]),
  ]);
  thing.scale.setScalar(1.12);
  return group(thing);
}

export default {
  name: 'toilet',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
