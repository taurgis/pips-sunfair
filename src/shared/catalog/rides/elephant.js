/** @file The sleeping elephant of the flower garden, who is a ride once awake (docs/rides/elephant.md). */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'elephant', area: 'garden', w: 5, h: 7, cx: 2.8, cy: 3.05, front: 5.24,
  seats: 14, round: 100, wild: 0, tall: 5.4, giant: true,
  ...yard(5, 7, 5.24),
};
