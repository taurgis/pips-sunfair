/** @file The swan pond (docs/rides/swan-pond.md): four boats of two, a round of 46 s. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'swan-pond', sides: 4, area: 'garden', w: 5, h: 4, cx: 2.5, cy: 1.5, front: 2.88,
  seats: 8, round: 76, wild: 0, tall: 1.3,
  ...yard(5, 4, 2.88),
};
