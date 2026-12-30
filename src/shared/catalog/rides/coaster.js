/** @file The station of a coaster (docs/rides/coaster.md). The round of a drawn coaster follows from its track. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'coaster', area: 'meadow', w: 4, h: 3, cx: 2, cy: 1, front: 1.83,
  seats: 12, round: 60, wild: 2, tall: 2.8, track: true,
  ...yard(4, 3, 1.83),
};
