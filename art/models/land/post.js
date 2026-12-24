/** @file A fence post. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { cyl, mesh } from '../../kit/index.js';

const make = () => mesh([cyl(0.05, 0.06, 1, '#fff3dc', [0, 0.5, 0], 7)]);

export default {
  name: 'post',
  ride: { keep: 200 },
  set: 'common',
  sketch: true,
  frames: { e: make },
};
