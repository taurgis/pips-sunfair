/** @file The ice cream stall. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { at, cone, group, mesh, nub } from '../../kit/index.js';
import { hut } from './stall-hut.js';

function make() {
  const thing = group(
    mesh(hut('#ff9dbb')),
    at(
      mesh([
        cone(0.13, 0.3, '#f0b566', [0, 0.13, 0], 10).rotateX(Math.PI).translate(0, 0.3, 0),
        nub([0, 0.36, 0], [0.17, 0.16, 0.17], '#ffffff'),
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
  name: 'icecream',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
