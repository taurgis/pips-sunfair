/**
 * @file The lily boats (docs/rides/lily-boats.md): a quay beside water that the child drew, and two boats of four. The round
 * follows from the way that they sail.
 */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'lily-boats', sides: 4, area: 'meadow', w: 4, h: 2, cx: 2, cy: 1, front: 0.83, boats: true,
  seats: 8, round: 90, wild: 0, tall: 1.32,
  ...yard(4, 2, 0.83),
};
