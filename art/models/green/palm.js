/** @file A palm with coconuts of the first pixel park (docs/reference/park/bake/), on a patch of sand. */
import { mesh, nub, rod, tube } from '../../kit/index.js';
import { dot } from './leaf.js';
import { SAND, patch } from './parts.js';

const solid = (colour) => (t, th, out) => out.set(colour);
const TAU = Math.PI * 2;

const make = () =>
  mesh([
    ...patch(0.3, SAND),
    dot([0.13, 0.035, 0.09], [0.055, 0.045, 0.05], '#8a5a34'),
    dot([-0.15, 0.03, 0.15], [0.035, 0.025, 0.035], '#c9a06a'),
    rod(
      [
        [0, 0, 0],
        [0.1, 0.8, 0],
        [0.32, 1.7, 0.05],
      ],
      0.085,
      '#c98f5a',
      10,
    ),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * TAU;
      return tube({
        path: [
          [0.32, 1.7, 0.05],
          [0.32 + Math.sin(a) * 0.5, 1.95, 0.05 + Math.cos(a) * 0.5],
          [0.32 + Math.sin(a) * 0.95, 1.55, 0.05 + Math.cos(a) * 0.95],
        ],
        steps: 8,
        ring: 6,
        radius: (t) => 0.12 * (1 - t) + 0.03,
        color: solid(i % 2 ? '#5fb552' : '#7acb66'),
      });
    }),
    nub([0.42, 1.6, 0.2], [0.1, 0.1, 0.1], '#8a5a34'),
    nub([0.24, 1.58, 0.18], [0.1, 0.1, 0.1], '#a8744d'),
  ]);

export default {
  name: 'palm',
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
