/** @file The fountain. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { cyl, mesh, nub, rod } from '../../kit/index.js';

const TAU = Math.PI * 2;

const make = () =>
  mesh([
    cyl(1.35, 1.42, 0.3, '#d3dadd', [0, 0.15, 0], 32),
    cyl(1.22, 1.22, 0.06, '#5fc4ee', [0, 0.3, 0], 32),
    cyl(0.22, 0.3, 0.8, '#d3dadd', [0, 0.6, 0], 14),
    cyl(0.62, 0.3, 0.16, '#e6ecee', [0, 1.0, 0], 20),
    cyl(0.54, 0.54, 0.04, '#8fdcf2', [0, 1.09, 0], 20),
    ...Array.from({ length: 8 }, (_, i) =>
      rod(
        [
          [Math.sin((i * TAU) / 8) * 0.5, 1.1, Math.cos((i * TAU) / 8) * 0.5],
          [Math.sin((i * TAU) / 8) * 0.8, 1.05, Math.cos((i * TAU) / 8) * 0.8],
          [Math.sin((i * TAU) / 8) * 0.95, 0.35, Math.cos((i * TAU) / 8) * 0.95],
        ],
        0.035,
        '#c6eefb',
        8,
      ),
    ),
    rod(
      [
        [0, 1.1, 0],
        [0, 1.7, 0],
      ],
      0.07,
      '#c6eefb',
      6,
    ),
    nub([0, 1.75, 0], [0.14, 0.12, 0.14], '#ffffff'),
  ]);

export default {
  name: 'fountain',
  ride: { big: 6, keep: 900 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
