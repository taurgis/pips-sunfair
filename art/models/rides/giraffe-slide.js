/**
 * @file The giraffe slide (docs/rides/giraffe-slide.md): a giraffe that is the tower of a helter skelter. Three
 * models: what stands still, the head that turns after the visitors, and the leaf that a visitor slides on.
 */
import { at, group, mesh, nub, rod, role } from '../../kit/index.js';
import { around, booth } from './form.js';
import { giraffeBody, giraffeHead, headTurned } from './giraffe-tower.js';
import { frame } from './giraffe-slide-frame.js';
import { NECK_TOP } from '../../../src/render/rides/giraffe-slide-way.js';
import spec from '../../../src/shared/catalog/rides/giraffe-slide.js';

/** What stands still; the park draws her head on top of it, live. */
const bare = () => group(giraffeBody(), frame(), around(spec), booth(spec));
/** The whole of her at rest, looking to +x: what a finger holds while putting her down. */
const whole = () => group(bare(), at(giraffeHead(), NECK_TOP[0], NECK_TOP[1], NECK_TOP[2], Math.PI / 2));

/** A leaf as a mat, its stalk to the back. */
const leaf = () => mesh([
  nub([0, 0.012, 0.03], [0.15, 0.014, 0.2], role('leaf')),
  rod([[0, 0.028, -0.2], [0, 0.03, 0.2]], 0.008, role('leaf', 'dark'), 4),
  rod([[0, 0.02, -0.15], [0, 0.02, -0.25]], 0.012, role('leaf', 'dark'), 3),
]);

/** The head and the leaf move, so they are drawn from their shapes at exactly their place and turn; a shape looks to +z. */
export default [
  { name: 'giraffe-slide', set: 'garden', casts: true, ride: { big: 6 }, frames: { e: whole, bare }, shapes: { e: bare } },
  {
    name: 'giraffe-slide-head', set: 'garden', live: true, outline: false, ride: { big: 2, keep: 600, cap: [1300, 500] }, frames: {},
    shapes: {
      e: () => headTurned(0),
      shut: () => headTurned(0, { shut: true }),
      left: () => headTurned(0, { flick: 1 }),
      right: () => headTurned(0, { flick: -1 }),
    },
  },
  { name: 'giraffe-slide-mat', set: 'garden', live: true, outline: false, frames: {}, shapes: { e: leaf } },
];
