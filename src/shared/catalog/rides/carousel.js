/** @file The carousel (docs/rides/carousel.md): 8 seats, a round of 30 s. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'carousel', area: 'meadow', w: 3, h: 4, cx: 1.5, cy: 1.5, front: 2.88,
  seats: 8, round: 50, wild: 0, tall: 2.6,
  ...yard(3, 4, 2.88, 8),
};
