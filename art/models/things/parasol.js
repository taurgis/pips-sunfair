/** @file A parasol with a towel. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { box, cyl, mesh, striped } from '../../kit/index.js';

const make = () =>
  mesh([
    cyl(0.03, 0.03, 1.1, '#fff8ea', [0, 0.55, 0], 6),
    ...striped(0.72, 0.32, 1.15, '#ffb52e', '#ffffff', 12),
    box(0.34, 0.05, 0.8, 0.02, '#5fc4ee', [0.42, 0.05, 0.2]),
  ]);

export default {
  name: 'parasol',
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
