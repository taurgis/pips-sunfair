/**
 * @file The ice cream stall: a cart with two big wheels under a round striped canopy, with a cone of three scoops that
 * leans on top and turns slowly (docs/rides/stalls.md).
 */
import {
  INK, ball, box, cone, cyl, donut, footPoint, frontPoint, group, mesh, nub, postPoint, ringRim, rod, role, striped, topPoint,
} from '../../kit/index.js';
import { board, COUNTER, crate, FRONT, gate, lights, scallops, shutter, stallModel } from './stall-parts.js';

const BODY = role('cloth', 'light');
const TOP = '#fff8ea';
const POSTS = [[-0.43, 0.42], [0.43, 0.42], [-0.43, -0.42], [0.43, -0.42]];

/** A big wheel on the front of the cart, nearly as high as the counter: a dark tyre, a white disc with spokes and a hub. */
const wheel = (x) => [
  cyl(0.115, 0.115, 0.02, TOP, [0, 0, 0], 20).rotateX(Math.PI / 2).translate(x, 0.14, FRONT + 0.004),
  donut(0.115, 0.022, '#3d5a80', [x, 0.14, FRONT + 0.016]),
  ...[0, 1, 2, 3].map((k) => box(0.22, 0.018, 0.012, 0.005, '#c78d5c').rotateZ((k * Math.PI) / 4).translate(x, 0.14, FRONT + 0.018)),
  nub([x, 0.14, FRONT + 0.032], [0.036, 0.036, 0.022], '#ffb52e'),
];

/**
 * The cart itself: a box at each side of the gate and its worktop, boards at the sides, a freezer chest with two round
 * lids across the back, and the handle that it is pushed by.
 */
function cart() {
  return [
    ...[-1, 1].flatMap((s) => [
      box(0.3, 0.2, 0.09, 0.02, BODY, [0.315 * s, 0.17, FRONT - 0.05]),
      box(0.32, 0.03, 0.15, 0.01, TOP, [0.32 * s, COUNTER - 0.015, FRONT - 0.035]),
      box(0.05, 0.2, 0.86, 0.016, BODY, [0.44 * s, 0.17, -0.02]),
      box(0.07, 0.028, 0.88, 0.01, TOP, [0.44 * s, COUNTER - 0.016, -0.02]),
      ...wheel(0.315 * s),
      cyl(0.02, 0.02, 0.07, '#8a5a34', [0.44 * s, 0.035, -0.3], 8),
    ]),
    box(0.86, 0.2, 0.34, 0.02, BODY, [0, 0.17, -0.27]),
    box(0.9, 0.03, 0.38, 0.01, TOP, [0, COUNTER - 0.015, -0.27]),
    ...[-0.2, 0.2].flatMap((x) => [
      cyl(0.11, 0.11, 0.03, '#9fb0ba', [x, COUNTER + 0.012, -0.25], 18),
      nub([x, COUNTER + 0.035, -0.25], [0.03, 0.022, 0.03], role('cloth', 'dark')),
    ]),
    rod([[0.46, 0.25, -0.12], [0.54, 0.28, -0.12], [0.54, 0.28, -0.34], [0.46, 0.25, -0.34]], 0.018, '#8a5a34', 8),
  ];
}

/** Three tubs with a scoop heaped in each, a stack of cones with one filled, and the napkins. */
const food = () => [
  ...[['#ff9dbb', -0.405], ['#fff3c9', -0.3], ['#8bd36f', -0.195]].flatMap(([colour, x]) => [
    cyl(0.052, 0.046, 0.06, '#5b7a8c', [x, COUNTER + 0.03, FRONT - 0.035], 12),
    ball([x, COUNTER + 0.08, FRONT - 0.035], [0.055, 0.048, 0.055], colour),
  ]),
  ...[0.23, 0.3].map((x) => cone(0.042, 0.13, '#f0b566', [x, COUNTER + 0.065, FRONT - 0.04], 10)),
  cone(0.042, 0.11, '#f0b566', [0, 0, 0], 10).rotateX(Math.PI).translate(0.385, COUNTER + 0.055, FRONT - 0.035),
  ball([0.385, COUNTER + 0.135, FRONT - 0.035], [0.058, 0.054, 0.058], '#ff9dbb'),
];

const canopy = () => [
  cyl(0.54, 0.54, 0.02, role('cloth', 'dark'), [0, 1.19, 0], 32),
  ...striped(0.56, 0.3, 1.34, role('cloth'), role('roof2'), 16),
  ...scallops(0.548, 1.17, 16, [role('cloth'), role('roof2')]),
  nub([0, 1.49, 0], [0.07, 0.04, 0.07], role('trim')),
];

const picture = () => mesh([
  cone(0.028, 0.08, '#f0b566', [0, -0.03, 0], 8).rotateX(Math.PI).translate(0, -0.06, 0),
  nub([0, 0.015, 0.004], [0.036, 0.032, 0.02], '#ff9dbb'),
  nub([0, 0.055, 0.004], [0.028, 0.026, 0.018], '#8bd36f'),
]);

const still = () => group(
  mesh([
    ...cart(),
    ...food(),
    ...POSTS.map(([x, z]) => cyl(0.022, 0.024, 1.2, role('post'), [x, 0.6, z], 8)),
    // the back: a hatch in the freezer chest, and a crate that rides on it
    box(0.2, 0.16, 0.012, 0.006, role('cloth', 'dark'), [0.16, 0.17, -0.446]),
    nub([0.22, 0.19, -0.456], [0.016, 0.016, 0.012], '#ffd23e'),
    ...crate(-0.3, -0.37, COUNTER, 0.11),
    ...canopy(),
  ]),
  board(0.43, 0.72, FRONT - 0.005, picture(), role('cloth', 'dark')),
  ringRim(0.56, 1.21, 14),
  ...[[-0.43, 0.42], [0.43, 0.42]].map(([x, z]) => postPoint(x, 0.95, z)),
  frontPoint(-0.31, 0.2, FRONT + 0.05),
  topPoint(0, 1.52, 0, 0.12),
  footPoint(0.32, 0.41),
  footPoint(-0.32, 0.41),
);

/** The big cone with its three scoops, leaning, its tip at the origin. */
function sign() {
  const leaning = group(mesh([
    cone(0.16, 0.46, '#f0b566', [0, 0, 0], 14).rotateX(Math.PI).translate(0, 0.23, 0),
    ...[0.12, 0.24, 0.36].map((y) => donut(0.16 * (y / 0.46), 0.009, '#c9803f', [0, y, 0], [Math.PI / 2 + 0.25, 0, 0], Math.PI * 2, 16)),
    ball([-0.1, 0.5, 0], [0.15, 0.135, 0.15], '#ff9dbb'),
    ball([0.11, 0.52, 0.02], [0.14, 0.125, 0.14], '#fff3c9'),
    ball([0, 0.69, 0], [0.135, 0.125, 0.135], '#8bd36f'),
    nub([0.02, 0.83, 0.01], [0.032, 0.036, 0.032], '#ff5a4a'),
    rod([[0.02, 0.86, 0.01], [0.05, 0.9, 0.01]], 0.008, '#4d9a3f', 4),
    ...[[-0.16, 0.56, 0.06], [-0.07, 0.6, 0.09], [0.14, 0.57, 0.1], [0.03, 0.73, 0.11]].map((at) => nub(at, [0.014, 0.014, 0.014], INK)),
  ]));
  leaning.rotation.z = -0.16;
  return group(leaning);
}

/** How high over the ground the tip of the cone stands; render/crowd/friends.js turns it there. */
const TIP = 1.47;

/** The cone as the ride sees it, with the stall. */
const standing = () => {
  const cone3 = sign();
  cone3.position.y = TIP;
  return group(cone3);
};

const lit = () => lights(
  [-3, -2, -1, 0, 1, 2, 3].map((i) => [Math.sin(i * 0.33) * 0.58, 1.09, Math.cos(i * 0.33) * 0.58]),
);

const stall = stallModel({
  name: 'icecream',
  still,
  gateOf: (open) => gate(open, BODY, TOP),
  shutterOf: (down) => shutter(down, 1.05, 0.4, FRONT - 0.04, role('roof2'), role('cloth', 'dark')),
  lit,
  moving: standing,
  count: 0,
  ride: { big: 2.4 },
});

// The cone turns, so it is drawn live from its shape: a picture of it would tick.
export default [stall, { name: 'icecream-cone', set: 'common', live: true, frames: {}, shapes: { e: sign } }];
