/**
 * @file The train far out, where a tile is a few pixels wide (`RidePart.far`): `train-kettle-far` with its lid on it
 * and `train-basket-far`, each on a dark block where the wheels are, and `train-<animal>-far`, a visitor as two blocks
 * of its colours with its cap or scarf. No wheels, rods or faces. They also cast the shadow of the train at every size,
 * so they keep the outline and the colours of the near shapes. With twelve riders 600 triangles at most, counted in
 * the blocks of 32 that the painter draws (src/render/gl/shapes.js).
 */
import { group, mesh, role } from '../../kit/index.js';
import { TRAIN } from '../../../src/render/trains/numbers.js';
import { block, faces, lathe, live, outward, pipe } from './form.js';

const NAVY = '#3d5a80';
const RED = role('roof1');
const CREAM = role('roof2');
const BRASS = role('trim');
/** What is seen into a basket; the cream cushion in it shows when nobody sits there. */
const INSIDE = '#8f5a34';
const STRIPES = [role('roof1'), role('car1'), role('trim')];
const B = TRAIN.basket;

/** A box as its four sides and, apart, its top, so that each can have its colour. */
function box(colour, top, [x, z], [w, d], low, high) {
  const corners = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
  const at = (i, y) => [corners[i % 4][0], y, corners[i % 4][1]];
  return [
    outward(colour, [x, (low + high) / 2, z], ...corners.map((_, i) => [at(i, low), at(i + 1, low), at(i + 1, high), at(i, high)])),
    faces(top, [3, 2, 1, 0].map((i) => at(i, high))),
  ];
}

/** The kettle stands here, as in kettle.js. */
const AHEAD = 0.13;
const LONG = 1.16;

const kettle = () => group(mesh([
  block(NAVY, [0, 0.155, -0.05], [0.42, 0.27, 1.36], true),
  lathe(RED, 6, [[0.27, 0.32], [0.37, 0.6], [0.18, 0.9]], AHEAD, LONG),
  lathe(CREAM, 6, [[0.382, 0.575], [0.362, 0.665]], AHEAD, LONG),
  lathe(CREAM, 6, [[0.2, 0.885], [0, 1]], AHEAD, LONG),
  ...pipe(RED, [[0, 0.52, 0.45], [0, 0.66, 0.7], [0, 1, 0.8]], [0.13, 0.095, 0.08], 3),
  block(RED, [0, 0.47, -0.52], [0.62, 0.22, 0.34], true),
  ...pipe(BRASS, [[0, 0.8, 0.38], [0, 1.38, 0.1], [0, 1.42, -0.45], [0, 0.55, -0.74]], 0.04, 3),
]));

/** The height of the cloth at `x` across. */
const hump = (x) => B.roof.top - ((B.roof.top - B.roof.edge) * (x * x)) / (B.roof.side * B.roof.side);

/** The cloth in three stripes across, the middle one cream. */
function cloth(colour) {
  const { half, side } = B.roof;
  const stripe = (i) => [-side, 0].map((x) => {
    const [z0, z1, x1] = [-half + (2 * half * i) / 3, -half + (2 * half * (i + 1)) / 3, x + side];
    return [[x, hump(x), z0], [x, hump(x), z1], [x1, hump(x1), z1], [x1, hump(x1), z0]];
  });
  return [faces(colour, ...stripe(0), ...stripe(2)), faces(CREAM, ...stripe(1))];
}

const basket = (colour) => () => group(mesh([
  // only the sides: the basket stands on it
  box(NAVY, NAVY, [0, 0], [0.4, B.half * 2 - 0.04], 0.02, B.floor)[0],
  ...box('#cf9566', INSIDE, [0, 0], [B.side * 2 - 0.05, B.half * 2 - 0.05], B.floor, B.rim - 0.02),
  faces(CREAM, [[-0.3, B.rim - 0.01, -0.09], [-0.3, B.rim - 0.01, 0.07], [0.3, B.rim - 0.01, 0.07], [0.3, B.rim - 0.01, -0.09]]),
  ...cloth(colour),
]));

/**
 * Each animal as its colours: body, head, and how high its head reaches. Its cap is the top of the head, its scarf the
 * top of the body; a pack is behind it and does not show from here.
 */
const RIDERS = {
  duck: ['#ffd84d', '#ffd84d', 0.42],
  hedgehog: ['#8f5a34', '#ffe6c4', 0.44],
  mole: ['#6a6fc0', '#6a6fc0', 0.37],
  mouse: ['#b9c2d6', '#c8d0e2', 0.43],
  penguin: ['#3d5a80', '#fff8ea', 0.46],
  rabbit: ['#ffd9e4', '#ffd9e4', 0.55],
};

const rider = ([coat, face, tall], look) => () => group(mesh([
  ...box(coat, look === 'scarf' ? role('car1') : coat, [0, 0], [0.24, 0.18], 0, 0.19),
  ...box(face, look === 'cap' ? role('roof1') : face, [0, 0.02], [0.2, 0.18], 0.19, tall - 0.02),
]));

export default [
  live('train-kettle-far', { e: kettle }),
  live('train-basket-far', Object.fromEntries(STRIPES.map((colour, i) => [`c${i}`, basket(colour)]))),
  // the looks in the order of the near shapes (art/models/animals/form.js)
  ...Object.entries(RIDERS).map(([name, colours]) => live(`train-${name}-far`, Object.fromEntries(
    ['cap', 'scarf', 'pack'].map((look, l) => [`${l}`, rider(colours, look)])))),
];
