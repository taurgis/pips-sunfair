/**
 * @file The whistling kettle that pulls the baskets (docs/rides/park-train.md): `train-kettle` with its bow of brass
 * over the driver, and `train-lid`, which dances as the water boils. It looks to +z and its wheels, which are parts of
 * their own (wheels.js), stand at height 0, the top of the rails.
 */
import { INK, glowing, group, mesh, role } from '../../kit/index.js';
import { TRAIN } from '../../../src/render/trains/numbers.js';
import { block, cut, faces, jewel, lathe, live, outward, pipe, prism } from './form.js';

const RED = role('roof1');
const DEEP = role('roof1', 'dark');
const CREAM = role('roof2');
const BRASS = role('trim');
const NAVY = '#3d5a80';
const WOOD = '#8a5a34';
const LAMP = glowing('#fff6d8');

/** The kettle stands here, ahead of the middle of the engine. */
const AHEAD = 0.13;
const LONG = 1.16;
/** How far round the kettle is at each height: [radius, height]. */
const BELLY = [[0.25, 0.32], [0.34, 0.46], [0.335, 0.66], [0.26, 0.82], [0.17, 0.9]];
const radiusAt = (y) => {
  const i = BELLY.findIndex(([, h]) => h >= y);
  const [[r0, y0], [r1, y1]] = [BELLY[i - 1], BELLY[i]];
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
};

/** A point on the skin of the kettle: `a` turns from ahead to its left, `out` off the skin. */
function skin(a, y, out = 0) {
  const r = radiusAt(y) + out;
  return [Math.sin(a) * r, y, AHEAD + Math.cos(a) * r * LONG];
}

/** A dot of the enamel: a round spot that lies on the skin, large enough to be seen at the size of play. */
const spot = (a, y, r = 0.072) => faces(CREAM, Array.from({ length: 6 }, (_, i) => {
  const at = (i / 6) * Math.PI * 2;
  return skin(a + (Math.sin(at) * r) / radiusAt(y), y - Math.cos(at) * r, 0.014);
}));

const band = (colour, y, half, out = 0.008) => lathe(colour, 10, [[radiusAt(y - half) + out, y - half], [radiusAt(y + half) + out, y + half]], AHEAD, LONG);

/** A flat round with `n` corners that faces ahead. */
const disc = (colour, [x, y, z], rx, ry, n) => faces(colour, Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z];
}));

/** The corners of a round that looks out along `n`: `u`, `v` move in it, `lift` off it. */
function turned([x, y, z], yaw, pitch) {
  const n = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const u = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const v = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
  const at = (du, dv, lift) => [x + u[0] * du + v[0] * dv + n[0] * lift, y + v[1] * dv + n[1] * lift, z + u[2] * du + v[2] * dv + n[2] * lift];
  const round = (colour, r, count, [du, dv], lift) => faces(colour, Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return at(du + Math.cos(a) * r, dv + Math.sin(a) * r, lift);
  }));
  return { at, round };
}

/**
 * One eye, which is also a lamp: white with a large dark pupil, in a ring of brass, turned a little outwards and up so
 * that it is seen from ahead and from both slants.
 */
function eye(s) {
  const centre = [0.19 * s, 0.745, 0.52];
  const { at, round } = turned(centre, 0.42 * s, 0.16);
  const ring = (r, lift) => Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return at(Math.cos(a) * r, Math.sin(a) * r, lift);
  });
  const [back, front] = [ring(0.1, -0.11), ring(0.112, 0)];
  return [
    outward(BRASS, at(0, 0, -0.1), ...back.map((_, i) => [back[i], back[(i + 1) % 8], front[(i + 1) % 8], front[i]]), front),
    round(LAMP, 0.094, 8, [0, 0], 0.004),
    round(INK, 0.058, 6, [-0.014 * s, -0.006], 0.008),
    round('#ffffff', 0.019, 4, [-0.034 * s, 0.022], 0.012),
  ];
}

/** A wide smile under the spout, its corners turned up. */
function smile() {
  const line = [-0.72, -0.42, 0, 0.42, 0.72].map((a) => [a, 0.395 + 0.2 * a * a]);
  return faces(INK, ...line.slice(1).map(([a, y], i) => {
    const [b, z] = line[i];
    return [skin(b, z + 0.033, 0.018), skin(b, z - 0.033, 0.018), skin(a, y - 0.033, 0.018), skin(a, y + 0.033, 0.018)];
  }));
}

/** Two eyes, a red cheek under each, and the smile. */
const face = () => [
  ...[1, -1].flatMap((s) => [
    ...eye(s),
    faces('#ff9fb4', [skin(0.86 * s, 0.59, 0.012), skin(0.86 * s - 0.14, 0.55, 0.012), skin(0.86 * s, 0.51, 0.012), skin(0.86 * s + 0.14, 0.55, 0.012)]),
  ]),
  smile(),
];

/** The bow of the kettle goes over the driver, with a wooden grip as a little roof. */
const bow = () => [
  ...pipe(BRASS, [[0, 0.8, 0.38], [0, 1.2, 0.33], [0, 1.38, 0.1], [0, 1.43, -0.23], [0, 1.38, -0.53], [0, 1.12, -0.73], [0, 0.55, -0.74]], 0.032, 3),
  ...pipe(WOOD, [[0, 1.37, 0.11], [0, 1.43, -0.06], [0, 1.445, -0.25], [0, 1.395, -0.46]], 0.056, 4, [true, true]),
];

/**
 * Where the driver sits, open at the back and the top, behind the kettle. Its back corners are cut off far, so that the
 * first basket stays clear of them in the tightest bend.
 */
const cab = () => [
  prism(DEEP, cut(0.32, 0.23, 0.12, 0.1, -0.47), 0.35, 0.39),
  block(NAVY, [0, 0.32, -0.47], [0.38, 0.07, 0.5], true),
  ...[1, -1].flatMap((s) => [
    block(RED, [0.295 * s, 0.47, -0.408], [0.045, 0.16, 0.355]),
    block(CREAM, [0.295 * s, 0.565, -0.403], [0.065, 0.035, 0.365]),
    // from the side round to the back
    prism(RED, [[0.19 * s, -0.6775], [0.3175 * s, -0.575], [0.2725 * s, -0.565], [0.19 * s, -0.6325]], 0.39, 0.55, true),
    prism(CREAM, [[0.19 * s, -0.6875], [0.3275 * s, -0.575], [0.2625 * s, -0.56], [0.19 * s, -0.6225]], 0.5875, 0.6225, true),
  ]),
  block(RED, [0, 0.49, -0.655], [0.39, 0.2, 0.045]),
  block(CREAM, [0, 0.605, -0.655], [0.39, 0.035, 0.065]),
];

/** The frame with its beam and buffers ahead and the hook behind. */
const frame = () => [
  block(NAVY, [0, 0.24, -0.05], [0.38, 0.1, 1.34]),
  block(DEEP, [0, 0.2, 0.63], [0.6, 0.12, 0.06]),
  ...[1, -1].map((s) => disc(BRASS, [0.2 * s, 0.2, TRAIN.engine.front - 0.04], 0.052, 0.052, 6)),
  block('#5b7a8c', [0, 0.19, -0.74], [0.07, 0.045, 0.08]),
];

const kettle = () => group(mesh([
  lathe(RED, 10, BELLY, AHEAD, LONG),
  band(CREAM, 0.64, 0.025),
  lathe(BRASS, 10, [[0.2, 0.885], [0.19, 0.915]], AHEAD, LONG),
  ...[[-1.4, 0.52], [1.4, 0.52], [-2.45, 0.72], [2.45, 0.72]].map(([a, y]) => spot(a, y)),
  // the spout is its nose and its chimney
  ...pipe(RED, [[0, 0.52, 0.45], [0, 0.6, 0.66], [0, 0.8, 0.72], [0, 0.99, 0.8]], [0.12, 0.092, 0.072, 0.062], 6),
  ...pipe(BRASS, [[0, 0.975, 0.794], [0, 1.025, 0.814]], 0.084, 6, [false, true]),
  faces('#3b2417', ...[Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * 6.283) * 0.05, 1.028, 0.815 + Math.cos((i / 6) * 6.283) * 0.05])]),
  ...face(),
  ...bow(),
  ...cab(),
  ...frame(),
]));

/** The lid with its knob, about the middle of its rim. */
const lid = () => group(mesh([
  lathe(CREAM, 8, [[0.185, 0], [0.14, 0.065], [0.02, 0.092]]),
  lathe(DEEP, 8, [[0.19, -0.022], [0.205, 0.008]]),
  jewel([0, 0.125, 0], 0.055, BRASS),
]));

/**
 * The mouse who drives, seen only from close by: a body, a head with two round ears, a pink nose and a red cap, in the
 * colours of the mouse who visits. It sits on its own `seat` at height 0 and looks ahead.
 */
const driver = () => group(mesh([
  lathe('#b9c2d6', 6, [[0.085, 0], [0.06, 0.11], [0.02, 0.15]]),
  lathe('#c8d0e2', 6, [[0.03, 0.12], [0.105, 0.19], [0.08, 0.26], [0.02, 0.29]]),
  ...[1, -1].flatMap((s) => [
    disc('#b9c2d6', [0.1 * s, 0.3, -0.012], 0.065, 0.065, 6),
    disc('#ffc3d0', [0.1 * s, 0.3, -0.01], 0.042, 0.042, 5),
    faces('#b9c2d6', Array.from({ length: 6 }, (_, i) => [0.1 * s - Math.cos((i / 6) * 6.283) * 0.065, 0.3 + Math.sin((i / 6) * 6.283) * 0.065, -0.014])),
    disc(INK, [0.043 * s, 0.215, 0.103], 0.016, 0.022, 4),
  ]),
  jewel([0, 0.175, 0.115], 0.028, '#ff9fb4'),
  lathe(RED, 6, [[0.075, 0.265], [0.04, 0.305], [0.005, 0.315]], 0.02),
]));

export default [live('train-kettle', { e: kettle }), live('train-lid', { e: lid }), live('train-driver', { e: driver })];
