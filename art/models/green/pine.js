/** @file A pine tree. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { mesh } from '../../kit/index.js';
import { pine } from './parts.js';

const make = () => mesh(pine(0));

export default {
  name: 'pine',
  ride: { keep: 200 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
