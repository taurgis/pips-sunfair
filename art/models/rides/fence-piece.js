/**
 * @file One post and one tile of rails of a ride's fence (form.js), for the pictures of the other sides of a ride: drawn
 * from these, the fence is as sharp as in the baked picture (render/gl/fence.js). One piece for all rides.
 */
import { group, mesh, rod, role } from '../../kit/index.js';
import { FENCE_RAILS } from '../../../src/shared/shape.js';
import { post } from './form.js';

const rails = () => mesh(FENCE_RAILS.map((y) => rod([[0, y, 0], [0, y, 0.5], [0, y, 1]], 0.012, role('post'), 8)));

export default {
  name: 'fence-piece', set: 'common', outline: false, live: true, frames: {},
  shapes: { post: () => group(mesh(post(0, 0, 0.3))), rail: () => group(rails()) },
};
