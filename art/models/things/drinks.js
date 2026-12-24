/**
 * @file The drink stall: a round kiosk like half a lemon, with a great cup and straw and a slice of lemon on top. In a
 * glass tank on the counter the bubbles rise, and its tap drips (docs/rides/stalls.md).
 */
import * as THREE from 'three';
import {
  ball, box, cyl, donut, footPoint, frontPoint, group, mesh, nub, paintFlat, postPoint, ringRim, rod, role, topPoint,
} from '../../kit/index.js';
import { arc, board, bothFaces, COUNTER, crate, gate, lights, scallops, stallModel } from './stall-parts.js';

const LEMON = role('trim');
const PITH = '#fff6de';
/** Half the gate, as a part of a turn on the ring. */
const DOOR = 0.064;
const R = 0.47;
const POSTS = [-0.142, 0.142, -0.36, 0.36].map((a) => [Math.sin(a * Math.PI * 2) * 0.42, Math.cos(a * Math.PI * 2) * 0.42]);

/** The round counter, open at the front for the gate, with a ring of pith round it and a worktop. */
const counter = () => [
  arc(0.41, R, DOOR, 0.45, 0, COUNTER - 0.03, LEMON),
  arc(0.41, R, 0.55, 1 - DOOR, 0, COUNTER - 0.03, LEMON),
  arc(R - 0.005, R + 0.008, DOOR, 0.45, 0.1, 0.05, PITH),
  arc(R - 0.005, R + 0.008, 0.55, 1 - DOOR, 0.1, 0.05, PITH),
  arc(0.38, 0.5, DOOR, 0.45, COUNTER - 0.03, 0.03, PITH),
  arc(0.38, 0.5, 0.55, 1 - DOOR, COUNTER - 0.03, 0.03, PITH),
  // the back door, lower than the counter
  arc(0.41, 0.45, 0.45, 0.55, 0, 0.19, role('trim', 'dark')),
  nub([0.08, 0.13, -0.46], [0.018, 0.018, 0.018], '#8a5a34'),
];

/** The roof: half a lemon, its rind up, with the white and the pale segments seen from below. */
function dome() {
  const half = new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.55, 0.36, 0.55).translate(0, 1.2, 0);
  const under = new THREE.CircleGeometry(0.54, 32).rotateX(Math.PI / 2).translate(0, 1.2, 0);
  return [
    paintFlat(half, LEMON),
    paintFlat(bothFaces(under), '#ffe9b8'),
    donut(0.54, 0.022, PITH, [0, 1.2, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 40),
    ...Array.from({ length: 8 }, (_, i) => rod([[0, 1.19, 0], [Math.sin((i * Math.PI) / 4) * 0.5, 1.19, Math.cos((i * Math.PI) / 4) * 0.5]], 0.012, PITH, 3)),
    ...scallops(0.548, 1.17, 16, [LEMON, PITH]),
  ];
}

/** The great cup on the roof, with its straw and a slice of lemon on the rim. */
const cup = () => [
  cyl(0.19, 0.13, 0.46, '#8bd3f5', [0, 1.75, 0], 20),
  cyl(0.205, 0.2, 0.05, PITH, [0, 1.99, 0], 20),
  cyl(0.175, 0.17, 0.035, '#c4e86f', [0, 1.65, 0.004], 20),
  rod([[0.02, 1.9, 0], [0.08, 2.16, 0], [0.2, 2.21, 0]], 0.028, '#ff5a4a', 8),
  cyl(0.11, 0.11, 0.045, '#ffd84d', [0, 0, 0], 20).rotateX(Math.PI / 2).translate(-0.19, 2.0, 0.06),
  cyl(0.085, 0.085, 0.055, '#fff3c9', [0, 0, 0], 20).rotateX(Math.PI / 2).translate(-0.19, 2.0, 0.062),
  ...Array.from({ length: 6 }, (_, i) => rod([
    [-0.19, 2.0, 0.093], [-0.19 + Math.cos((i * Math.PI) / 3) * 0.08, 2.0 + Math.sin((i * Math.PI) / 3) * 0.08, 0.093],
  ], 0.006, '#ffd84d', 3)),
];

/** The tank with its tap and the cup under it, and the cups that wait at the other side. */
const things = () => [
  box(0.13, 0.03, 0.11, 0.008, '#5b7a8c', [-0.31, COUNTER + 0.015, 0.31]),
  cyl(0.058, 0.058, 0.16, '#c6eefb', [-0.31, COUNTER + 0.11, 0.31], 14),
  cyl(0.064, 0.064, 0.025, '#5b7a8c', [-0.31, COUNTER + 0.2, 0.31], 14),
  rod([[-0.27, COUNTER + 0.09, 0.35], [-0.23, COUNTER + 0.09, 0.39]], 0.013, '#9fb0ba', 4),
  cyl(0.026, 0.02, 0.055, '#5fc4ee', [-0.23, COUNTER + 0.028, 0.39], 10),
  ...[[0.22, 0.37, '#ffa03a'], [0.31, 0.3, '#ff6f9c'], [0.39, 0.21, '#5fc4ee']].flatMap(([x, z, colour]) => [
    cyl(0.042, 0.03, 0.11, colour, [x, COUNTER + 0.055, z], 10),
    cyl(0.046, 0.046, 0.016, '#ffffff', [x, COUNTER + 0.115, z], 10),
    rod([[x, COUNTER + 0.1, z], [x + 0.03, COUNTER + 0.2, z]], 0.01, '#ff5a4a', 4),
  ]),
];

const picture = () => mesh([
  cyl(0.038, 0.026, 0.085, '#5fc4ee', [0, -0.02, 0], 10).scale(1, 1, 0.4),
  rod([[0.005, 0.02, 0.006], [0.028, 0.07, 0.006]], 0.007, '#ff5a4a', 4),
  nub([-0.032, 0.026, 0.008], [0.022, 0.022, 0.008], '#ffd84d'),
]);

const still = () => group(
  mesh([
    ...counter(),
    ...POSTS.map(([x, z]) => cyl(0.022, 0.024, 1.2, role('post'), [x, 0.6, z], 8)),
    ...things(),
    // crates of lemons at the back
    ...crate(-0.2, -0.24),
    ...crate(0.2, -0.24),
    ...[-0.24, -0.17, 0.17, 0.24].map((x, k) => ball([x, 0.13, -0.24 + (k % 2) * 0.03], [0.042, 0.034, 0.034], '#ffd84d')),
    ...dome(),
    ...cup(),
  ]),
  board(0.43, 0.7, 0.2, picture(), LEMON),
  ringRim(0.55, 1.21, 14),
  ...POSTS.slice(0, 2).map(([x, z]) => postPoint(x, 0.95, z)),
  frontPoint(-0.2, 0.15, 0.44),
  topPoint(0, 2.04, 0, 0.2),
  footPoint(0.3, 0.31),
  footPoint(-0.3, 0.31),
);

/** Bubbles that rise in the tank and a drop that falls from its tap, `p` of one round. */
function bubbles(p) {
  const rise = (k) => (p + k / 3) % 1;
  return group(mesh([
    ...[0, 1, 2].map((k) => nub([-0.33 + k * 0.022, COUNTER + 0.055 + rise(k) * 0.12, 0.372], [0.013, 0.013, 0.008], '#ffffff')),
    nub([-0.23, COUNTER + 0.078 - p * 0.025, 0.392], [0.01, 0.016, 0.01], '#5fc4ee'),
  ]));
}

/** The shutter of the round kiosk: a curved blind in the front third. */
const blind = (down) => {
  const h = (1.05 - COUNTER) * down;
  return group(mesh([
    arc(0.4, 0.42, -0.17, 0.17, 1.05 - h, h, PITH),
    ...Array.from({ length: Math.max(1, Math.round(h / 0.12)) }, (_, i) => arc(0.4, 0.428, -0.17, 0.17, 1.05 - h + i * 0.12, 0.016, LEMON)),
  ]));
};

const lit = () => lights(
  [-3, -2, -1, 0, 1, 2, 3].map((i) => [Math.sin(i * 0.33) * 0.57, 1.08, Math.cos(i * 0.33) * 0.57]),
);

export default stallModel({
  name: 'drinks',
  still,
  gateOf: (open) => gate(open, LEMON, PITH),
  shutterOf: blind,
  lit,
  moving: bubbles,
  count: 8,
  ride: { big: 2.4 },
});
