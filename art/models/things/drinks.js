/** @file The drinks stall. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { at, cyl, group, mesh } from '../../kit/index.js';
import { hut } from './stall-hut.js';

function make() {
  const thing = group(
    mesh(hut('#5fc4ee')),
    at(
      mesh([
        cyl(0.15, 0.11, 0.3, '#5fc4ee', [0, 0.15, 0], 14),
        cyl(0.17, 0.17, 0.04, '#ffffff', [0, 0.31, 0], 14),
        cyl(0.02, 0.02, 0.26, '#ff6a55', [0.05, 0.42, 0], 6),
      ]),
      0,
      1.12,
      0,
    ),
  );
  thing.scale.setScalar(1.12);
  return group(thing);
}

export default {
  name: 'drinks',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
