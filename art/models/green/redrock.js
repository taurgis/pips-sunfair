/** @file A red rock. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { mesh } from '../../kit/index.js';
import { stone } from './parts.js';

const make = () => mesh(stone('#e08a4e', '#f2ab6c'));

export default {
  name: 'redrock',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
