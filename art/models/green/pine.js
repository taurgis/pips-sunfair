/**
 * @file A pine tree, from the first pixel park (docs/reference/park/bake/), made slimmer: it can be planted beside a
 * path, and nobody may walk through its branches. It stands in bare earth, as the other trees do.
 */
import { mesh } from '../../kit/index.js';
import { bed, seeded } from './leaf.js';
import { patch, pine } from './parts.js';

const make = () => mesh([...patch(0.42, '#a8764a'), ...bed(0.24, seeded(5), 6), ...pine(0, 0.8)]);

export default {
  name: 'pine',
  ride: { keep: 200 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
