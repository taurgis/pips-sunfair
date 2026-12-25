/** @file The swing boat (docs/rides/swing-boat.md): a rowing boat of five benches for two, 24 s of swinging a round. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'swing-boat', sides: 4, area: 'garden', w: 4, h: 3, cx: 2, cy: 1.02, front: 1.98,
  seats: 10, round: 60, wild: 1, tall: 2.7,
  ...yard(4, 3, 1.98),
};
