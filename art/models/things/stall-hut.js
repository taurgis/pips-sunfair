/** @file The little house of a stall in the first pixel park. */
import { both, box, cyl, striped } from '../../kit/index.js';

export const hut = (roof, wall = '#fff3dc') => [
  box(0.72, 0.5, 0.56, 0.06, wall, [0, 0.27, -0.02]),
  box(0.84, 0.08, 0.68, 0.03, '#c78d5c', [0, 0.5, 0.04]),
  ...striped(0.62, 0.36, 1.0, roof, '#ffffff', 12),
  ...both((s) => cyl(0.03, 0.03, 0.42, '#c78d5c', [0.33 * s, 0.72, 0.24], 8)),
];
