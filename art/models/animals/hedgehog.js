/** @file The hedgehog of the first pixel park, as it is (docs/reference/park/bake/). */
import { INK, look, nub } from '../../kit/index.js';
import { sketchAnimal } from './sketch-animal.js';

const shape = () => [
  nub([0, 0.25, -0.04], [0.21, 0.23, 0.19], '#8f5a34'),
  nub([0, 0.23, 0.08], [0.15, 0.19, 0.13], '#ffe6c4'),
  nub([0, 0.41, 0.09], [0.14, 0.12, 0.12], '#ffe6c4'),
  ...[-2, -1, 0, 1, 2].flatMap((k) =>
    [0, 1].map((j) =>
      nub([k * 0.075, 0.44 - Math.abs(k) * 0.045 - j * 0.13, -0.09 - j * 0.09], [0.04, 0.09, 0.04], '#6f4122', [-0.7, 0, -k * 0.25]),
    ),
  ),
  ...look(0.44, 0.19),
  nub([0, 0.4, 0.22], [0.035, 0.03, 0.035], INK),
];

export default sketchAnimal('hedgehog', { shape, foot: '#e0b183', top: 0.5 });
