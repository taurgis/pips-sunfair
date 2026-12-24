/**
 * @file The clouds over the areas that are closed: three shapes, so that a sky full of them is not a pattern, each in three
 * sizes for a cloud that drifts apart. White on top, bluer below, round all the way.
 */
import { ball, group, mesh } from '../../kit/index.js';

const TOP = '#ffffff';
const SIDE = '#f2f8fc';
const UNDER = '#e3ecf2';

/** A puff: middle, radius, how flat, colour. */
const puff = ([x, y, z, r, flat, colour]) => ball([x, y, z], [r, r * flat, r * 0.86], colour, { seg: [18, 12] });

const SHAPES = {
  cloud: [
    [0, 0.62, 0, 0.82, 0.78, TOP], [-0.78, 0.44, 0.2, 0.62, 0.7, SIDE], [0.8, 0.46, 0.05, 0.66, 0.72, SIDE],
    [0.12, 0.38, 0.55, 0.62, 0.62, SIDE], [-0.34, 0.36, -0.4, 0.6, 0.66, UNDER], [0.5, 0.3, 0.4, 0.55, 0.56, UNDER],
    [-1.18, 0.3, 0.08, 0.34, 0.7, UNDER], [1.24, 0.3, 0.14, 0.34, 0.66, UNDER],
  ],
  'cloud-two': [
    [-0.34, 0.66, 0, 0.72, 0.82, TOP], [0.55, 0.52, 0.12, 0.62, 0.8, TOP], [-1.0, 0.38, 0.1, 0.55, 0.66, SIDE],
    [0.1, 0.36, 0.48, 0.66, 0.6, SIDE], [1.1, 0.34, -0.05, 0.46, 0.7, UNDER], [0.2, 0.34, -0.42, 0.6, 0.66, UNDER],
  ],
  'cloud-three': [
    [0.05, 0.56, 0.02, 0.74, 0.74, TOP], [-0.66, 0.46, 0.16, 0.52, 0.7, SIDE], [0.78, 0.4, 0.14, 0.52, 0.68, SIDE],
    [0.38, 0.6, -0.2, 0.46, 0.8, TOP], [-0.2, 0.34, 0.46, 0.56, 0.58, SIDE], [-1.02, 0.28, 0.02, 0.32, 0.7, UNDER],
    [1.12, 0.26, 0.02, 0.3, 0.66, UNDER],
  ],
};

const SIZES = { e: 1, m: 0.66, s: 0.38 };

const made = (puffs, scale) => () => {
  const thing = mesh(puffs.map(puff));
  thing.scale.setScalar(scale);
  return group(thing);
};

export default Object.entries(SHAPES).map(([name, puffs]) => ({
  name,
  set: 'common',
  outline: false,
  ride: { big: 0.5 },
  frames: Object.fromEntries(Object.entries(SIZES).map(([frame, scale]) => [frame, made(puffs, scale)])),
}));
