/** @file The lighthouse. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { cone, cyl, glowing, group, mesh } from '../../kit/index.js';
import { stone } from '../green/parts.js';

function make() {
  const thing = mesh([
    ...stone('#b9c2c6', '#d3dadd').map((g) => g.scale(2.2, 1.6, 2.2)),
    ...[0, 1, 2, 3, 4].map((i) => cyl(0.62 - i * 0.07, 0.69 - i * 0.07, 0.62, i % 2 ? '#ffffff' : '#ff6a55', [0, 0.7 + i * 0.62, 0], 18)),
    cyl(0.48, 0.48, 0.1, '#5b7a8c', [0, 3.55, 0], 16),
    cyl(0.27, 0.27, 0.42, glowing('#ffe08a'), [0, 3.8, 0], 12),
    cone(0.4, 0.4, '#ff6a55', [0, 4.2, 0], 16),
  ]);
  thing.scale.setScalar(1.35);
  return group(thing);
}

export default {
  name: 'lighthouse',
  ride: { big: 6, keep: 900 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
