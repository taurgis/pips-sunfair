/** @file The rabbit of the first pixel park, as it is (docs/reference/park/bake/). */
import { both, look, nub } from '../../kit/index.js';
import { sketchAnimal } from './sketch-animal.js';

const shape = () => [
  nub([0, 0.23, 0], [0.17, 0.2, 0.15], '#ffd9e4'),
  nub([0, 0.47, 0.02], [0.17, 0.15, 0.15], '#ffe6ee'),
  ...both((s) => [nub([0.08 * s, 0.7, -0.03], [0.045, 0.16, 0.035], '#ffd9e4', [0, 0, -0.16 * s])]),
  ...look(0.49, 0.15),
  nub([0, 0.45, 0.17], [0.025, 0.02, 0.02], '#ff7a9d'),
  nub([0, 0.2, -0.16], [0.06, 0.06, 0.05], '#ffffff'),
];

export default sketchAnimal('rabbit', { shape, foot: '#ffd9e4', top: 0.6 });
