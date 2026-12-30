/**
 * @file The station of the Moon ferry (docs/rides/moon-ferry.md). Like a coaster it comes from a drawn line, and its round
 * follows from the track: a boat that glides under a hill with moles in it, up to the moon and down into the water.
 */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'moon-ferry', area: 'meadow', w: 4, h: 3, cx: 2, cy: 1, front: 1.83,
  seats: 8, round: 60, wild: 2, tall: 2.8, track: true,
  ...yard(4, 3, 1.83),
};
