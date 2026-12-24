/** @file The giraffe slide (docs/rides/giraffe-slide.md): six, one after the other, 17 s. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'giraffe-slide', area: 'garden', w: 3, h: 4, cx: 1.5, cy: 1.3, front: 2.95,
  seats: 6, round: 28, wild: 1, tall: 3.6,
  ...yard(3, 4, 2.95, 6),
};
