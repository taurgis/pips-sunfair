/** @file A rock under snow. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, mesh } from '../../kit/index.js';
import { stone } from './parts.js';

const make = () => mesh([...stone('#a9bccb', '#c9dae6'), ball([0, 0.4, 0], [0.34, 0.13, 0.3], '#ffffff', { seg: [18, 12] })]);

export default {
  name: 'snowrock',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
