/** @file The sunflower wheel (docs/rides/sunflower-wheel.md): six gondolas of two, 36 s of turning a round. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'sunflower-wheel', sides: 4, area: 'garden', w: 4, h: 3, cx: 2, cy: 1.2, front: 1.67,
  seats: 12, round: 80, wild: 0, tall: 4.7,
  ...yard(4, 3, 1.67),
};
