/** @file The Sun Clock (docs/rides/sun-clock.md): a gift, one on an island. Two pine-cone cabins of four seats. */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'sun-clock', sides: 4, area: 'meadow', w: 5, h: 6, cx: 2.5, cy: 2.25, front: 4.6,
  // Ten ticks to get on, 42 to go up, look in at the window and come down, ten to get off.
  seats: 8, round: 62, wild: 0, once: true, tall: 7.6,
  ...yard(5, 6, 4.6),
};
