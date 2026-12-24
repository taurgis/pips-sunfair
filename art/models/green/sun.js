/** @file A sunflower. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { mesh } from '../../kit/index.js';
import { flower } from './parts.js';

const make = () => mesh(flower('#ffd23e', 1.15, 0.27).map((part) => part.rotateY(Math.PI / 4)));

export default {
  name: 'sun',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
