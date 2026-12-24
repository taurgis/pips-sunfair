/** @file The mouse of the first pixel park, as it is (docs/reference/park/bake/). */
import { both, look, nub } from '../../kit/index.js';
import { sketchAnimal } from './sketch-animal.js';

const shape = () => [
  nub([0, 0.21, 0], [0.15, 0.18, 0.14], '#b9c2d6'),
  nub([0, 0.41, 0.03], [0.14, 0.13, 0.14], '#c8d0e2'),
  ...both((s) => nub([0.13 * s, 0.54, -0.02], [0.1, 0.1, 0.03], '#ffc3d0')),
  ...look(0.43, 0.15, 0.06),
  nub([0, 0.39, 0.18], [0.025, 0.02, 0.02], '#ff7a9d'),
];

export default sketchAnimal('mouse', { shape, foot: '#ffc3d0', top: 0.53 });
