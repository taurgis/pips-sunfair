/** @file The penguin of the first pixel park, as it is (docs/reference/park/bake/). */
import { both, look, nub } from '../../kit/index.js';
import { sketchAnimal } from './sketch-animal.js';

const shape = () => [
  nub([0, 0.28, 0], [0.18, 0.27, 0.16], '#3d5a80'),
  nub([0, 0.24, 0.06], [0.13, 0.2, 0.12], '#ffffff'),
  nub([0, 0.46, 0.08], [0.11, 0.08, 0.08], '#ffffff'),
  ...both((s) => nub([0.18 * s, 0.27, 0], [0.035, 0.13, 0.07], '#2f4767', [0, 0, 0.25 * s])),
  ...look(0.48, 0.15, 0.06),
  nub([0, 0.43, 0.18], [0.04, 0.03, 0.05], '#ffb02e'),
];

export default sketchAnimal('penguin', { shape, foot: '#ff9c3a', top: 0.52 });
