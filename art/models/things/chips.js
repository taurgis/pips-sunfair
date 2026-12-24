/** @file The chips stall. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { at, box, group, mesh } from '../../kit/index.js';
import { hut } from './stall-hut.js';

function make() {
  const thing = group(
    mesh(hut('#ff6a55')),
    at(
      mesh([
        box(0.26, 0.24, 0.16, 0.03, '#ff6a55', [0, 0.12, 0]),
        ...[-2, -1, 0, 1, 2].map((k) => box(0.04, 0.24, 0.04, 0.01, '#ffd23e', [k * 0.05, 0.3 + (k % 2) * 0.03, 0])),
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
  name: 'chips',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
