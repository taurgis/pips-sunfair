/** @file The mole of the first pixel park, as it is (docs/reference/park/bake/). */
import { both, look, nub } from '../../kit/index.js';
import { sketchAnimal } from './sketch-animal.js';

const shape = () => [
  nub([0, 0.27, 0], [0.19, 0.26, 0.17], '#6a6fc0'),
  nub([0, 0.2, 0.07], [0.13, 0.15, 0.12], '#a9adf0'),
  ...look(0.42, 0.14, 0.07, 0.026),
  nub([0, 0.37, 0.19], [0.05, 0.04, 0.045], '#ff7f9c'),
  ...both((s) => nub([0.19 * s, 0.2, 0.09], [0.07, 0.055, 0.04], '#ffb1c2')),
];

export default sketchAnimal('mole', { shape, foot: '#ff9fb4', top: 0.5 });
