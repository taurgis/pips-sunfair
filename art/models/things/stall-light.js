/**
 * @file The warm light of an open stall, as a model of its own so that it goes out when the shutter falls: the painter
 * lights what stands near the lamps of a model. What is drawn of it is hidden inside the counter.
 */
import { group, lamp, mesh, nub } from '../../kit/index.js';

const e = () => group(
  mesh([nub([0, 0.15, 0.2], [0.02, 0.02, 0.02], '#ffe08a')]),
  lamp(-0.22, 0.8, 0.45, 0.9),
  lamp(0.22, 0.8, 0.45, 0.9),
);

export default { name: 'stall-light', set: 'common', frames: { e } };
