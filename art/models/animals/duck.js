/** @file The duck of the first pixel park, as it is (docs/reference/park/bake/). */
import { both, look, nub } from '../../kit/index.js';
import { sketchAnimal } from './sketch-animal.js';

const shape = () => [
  nub([0, 0.21, -0.02], [0.17, 0.17, 0.2], '#ffd84d'),
  nub([0, 0.44, 0.04], [0.14, 0.13, 0.13], '#ffe06b'),
  nub([0, 0.27, -0.22], [0.06, 0.07, 0.07], '#ffd84d', [0.6, 0, 0]),
  ...look(0.47, 0.15, 0.06),
  nub([0, 0.41, 0.19], [0.07, 0.025, 0.06], '#ff8f2e'),
  ...both((s) => nub([0.17 * s, 0.22, -0.02], [0.035, 0.09, 0.12], '#ffc928')),
];

export default sketchAnimal('duck', { shape, foot: '#ff8f2e', top: 0.56 });
