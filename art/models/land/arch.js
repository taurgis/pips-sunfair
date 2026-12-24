/** @file The red rock arch. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { group, mesh, tube } from '../../kit/index.js';
import { stone } from '../green/parts.js';

function make() {
  const thing = mesh([
    tube({
      path: [
        [-1.5, 0, 0],
        [-1.35, 1.7, 0],
        [0, 2.7, 0],
        [1.35, 1.7, 0],
        [1.5, 0, 0],
      ],
      steps: 24,
      ring: 9,
      radius: (t) => 0.55 + Math.sin(t * 19) * 0.08,
      color: (t, th, c) => c.set(Math.sin(t * 30) > 0 ? '#e08a4e' : '#f2ab6c'),
    }),
    ...stone('#d97a42', '#f2ab6c').map((g) => g.scale(1.7, 1.5, 1.7).translate(-1.7, 0, 0.5)),
    ...stone('#d97a42', '#f2ab6c').map((g) => g.scale(1.4, 1.2, 1.4).translate(1.8, 0, 0.5)),
  ]);
  thing.scale.setScalar(1.6);
  return group(thing);
}

export default {
  name: 'arch',
  ride: { big: 6 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
