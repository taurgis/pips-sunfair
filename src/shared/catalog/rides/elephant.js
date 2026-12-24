/** @file The sleeping elephant of the flower garden, who is a ride once awake (docs/rides/elephant.md). */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'elephant', area: 'garden', w: 5, h: 6, cx: 2.8, cy: 3.05, front: 4.95,
  seats: 14, round: 60, wild: 0, tall: 5.2, giant: true,
  ...yard(5, 6, 4.95, 14),
};
