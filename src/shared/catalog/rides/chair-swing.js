/** @file The chair swing (docs/rides/chair-swing.md): eight chairs on chains under a crown that goes up and round, 32 s a round. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'chair-swing', sides: 4, area: 'garden', w: 5, h: 5, cx: 2.5, cy: 2.1, front: 3.9,
  seats: 8, round: 74, wild: 2, tall: 4.35,
  ...yard(5, 5, 3.9),
};
