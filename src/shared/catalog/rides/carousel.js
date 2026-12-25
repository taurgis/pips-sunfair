/**
 * @file The carousel (docs/rides/carousel.md): 8 seats. A round is 10 ticks to sit down, 56 ticks of turning and 10
 * to get off (render/rides/form.js).
 */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'carousel', sides: 4, area: 'meadow', w: 3, h: 4, cx: 1.5, cy: 1.5, front: 2.88,
  seats: 8, round: 76, wild: 0, tall: 3.4,
  ...yard(3, 4, 2.88),
};
