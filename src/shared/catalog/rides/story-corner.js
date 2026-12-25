/**
 * @file The story corner (docs/rides/story-corner.md): a small stage on which an old story plays again and again, with
 * eight watchers standing before it. `tales`: how many stories it can tell.
 */
import { yard } from '../yard.js';

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'story-corner', sides: 4, tales: 3, area: 'garden', w: 4, h: 4, cx: 2, cy: 1.0, front: 2.85,
  seats: 8, round: 60, wild: 0, tall: 2.05,
  ...yard(4, 4, 2.85),
};
