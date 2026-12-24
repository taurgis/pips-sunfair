/** @file The swan pond (docs/rides/swan-pond.md): four boats of two, a round of 36 s. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'swan-pond', area: 'garden', w: 5, h: 4, cx: 2.5, cy: 1.5, front: 2.88,
  seats: 8, round: 60, wild: 0, tall: 1.3,
  ...yard(5, 4, 2.88, 8),
};
