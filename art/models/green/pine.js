/**
 * @file A pine tree, from the first pixel park (docs/reference/park/bake/), made slimmer: it can be planted beside a
 * path, and nobody may walk through its branches.
 */
import { mesh } from '../../kit/index.js';
import { pine } from './parts.js';

const make = () => mesh(pine(0, 0.8));

export default {
  name: 'pine',
  ride: { keep: 200 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
