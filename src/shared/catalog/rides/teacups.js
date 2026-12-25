/** @file The teacups (docs/rides/teacups.md): three cups of three, a round of 36 s, of which it turns 24. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'teacups', sides: 4, area: 'meadow', w: 3, h: 4, cx: 1.5, cy: 1.5, front: 2.88,
  seats: 9, round: 60, wild: 1, tall: 1.9,
  ...yard(3, 4, 2.88, true),
};
