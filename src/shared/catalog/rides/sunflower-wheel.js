/** @file The sunflower wheel (docs/rides/sunflower-wheel.md): six gondolas of two, a round of 36 s. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'sunflower-wheel', area: 'garden', w: 4, h: 3, cx: 2, cy: 1.2, front: 1.67,
  seats: 12, round: 60, wild: 0, tall: 4.4,
  ...yard(4, 3, 1.67, 12),
};
