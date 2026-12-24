/** @file The large striped umbrella. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { cyl, group, mesh, nub, striped } from '../../kit/index.js';

function make() {
  const thing = mesh([
    cyl(0.05, 0.05, 1.2, '#c78d5c', [0, 0.6, 0], 8),
    ...striped(1.5, 0.55, 1.4, '#5fb7e8', '#ffffff', 16),
    nub([0, 1.72, 0], [0.09, 0.09, 0.09], '#ffd23e'),
  ]);
  thing.scale.setScalar(0.72);
  return group(thing);
}

export default {
  name: 'shelter',
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
