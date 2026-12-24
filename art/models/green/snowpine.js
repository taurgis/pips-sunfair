/** @file A pine tree under snow. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { mesh } from '../../kit/index.js';
import { pine } from './parts.js';

const make = () => mesh(pine(1));

export default {
  name: 'snowpine',
  ride: { keep: 200 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
