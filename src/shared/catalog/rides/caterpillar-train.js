/** @file The caterpillar train (docs/rides/caterpillar-train.md): 8 seats, two laps a round. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'caterpillar-train', sides: 4, area: 'meadow', w: 5, h: 4, cx: 2.5, cy: 1.5, front: 2.88,
  seats: 8, round: 56, wild: 0, tall: 1.8,
  ...yard(5, 4, 2.88),
};
