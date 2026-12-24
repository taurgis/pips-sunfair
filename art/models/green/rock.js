/** @file A rock. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { mesh } from '../../kit/index.js';
import { stone } from './parts.js';

const make = () => mesh(stone('#b9c2c6', '#d3dadd'));

export default {
  name: 'rock',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
