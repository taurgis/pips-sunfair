/**
 * @file The chips stall: a square cabin with a pointed roof and a chimney that puffs, and a great bag of chips on top
 * (docs/rides/stalls.md).
 */
import * as THREE from 'three';
import {
  ball, box, cyl, footPoint, frontPoint, group, mesh, nub, paintFlat, postPoint, rim, role, topPoint,
} from '../../kit/index.js';
import { board, COUNTER, crate, facets, flaps, FRONT, gate, lights, shutter, stallModel } from './stall-parts.js';

const WALL = role('roof1', 'light');
const DARK = role('roof1', 'dark');
const TOP = '#fff8ea';
const CHIP = '#ffd23e';

/** Walls on three sides, the sides open near the front, with a window in each. */
const walls = () => [
  box(0.94, 1.1, 0.05, 0.012, WALL, [0, 0.55, -0.44]),
  ...[-1, 1].flatMap((s) => [
    box(0.05, 1.1, 0.44, 0.012, WALL, [0.445 * s, 0.55, -0.23]),
    box(0.054, 0.24, 0.2, 0.008, '#c6eefb', [0.445 * s, 0.66, -0.23]),
    box(0.06, 0.02, 0.22, 0.004, TOP, [0.445 * s, 0.53, -0.23]),
    box(0.06, 0.02, 0.22, 0.004, TOP, [0.445 * s, 0.79, -0.23]),
    box(0.05, 0.27, 0.42, 0.012, WALL, [0.445 * s, 0.135, 0.2]),
    box(0.06, 0.03, 0.42, 0.008, TOP, [0.445 * s, COUNTER - 0.015, 0.2]),
    box(0.05, 0.1, 0.46, 0.008, WALL, [0.445 * s, 1.05, 0.21]),
  ]),
  // a back door with a handle
  box(0.26, 0.56, 0.02, 0.008, DARK, [-0.18, 0.29, -0.47]),
  nub([-0.09, 0.32, -0.485], [0.018, 0.018, 0.014], CHIP),
  box(0.94, 0.1, 0.05, 0.01, WALL, [0, 1.05, FRONT - 0.02]),
];

/** The counter on both sides of the gate. */
const counter = () => [-1, 1].flatMap((s) => [
  box(0.3, 0.27, 0.06, 0.012, WALL, [0.315 * s, 0.135, FRONT - 0.03]),
  box(0.3, 0.05, 0.072, 0.008, DARK, [0.315 * s, 0.03, FRONT - 0.03]),
  box(0.32, 0.03, 0.12, 0.01, TOP, [0.32 * s, COUNTER - 0.015, FRONT - 0.02]),
]);

/** Chips in a paper cone, standing at [x, y, z]. */
const portion = (x, y, z) => [
  cyl(0.06, 0.032, 0.11, '#ff6a55', [x, y + 0.055, z], 8),
  cyl(0.064, 0.064, 0.016, '#fff8ea', [x, y + 0.075, z], 8),
  ...[-2, -1, 0, 1, 2].map((k) => box(0.017, 0.11, 0.017, 0.003, CHIP, [x + k * 0.021, y + 0.125 + Math.abs(k % 2) * 0.016, z + (k % 2) * 0.012])),
];

/** The fryer against the back wall, sacks of potatoes and the bottles on the counter. */
const inside = () => [
  box(0.3, 0.26, 0.14, 0.02, '#9fb0ba', [0.22, 0.13, -0.33]),
  box(0.32, 0.03, 0.16, 0.008, '#5b7a8c', [0.22, 0.27, -0.33]),
  ball([-0.3, 0.1, -0.3], [0.09, 0.11, 0.09], '#c9a26a'),
  nub([-0.3, 0.22, -0.3], [0.04, 0.03, 0.04], '#c9a26a'),
  ...crate(-0.13, -0.33, 0, 0.11),
  ...portion(-0.37, COUNTER, FRONT - 0.03),
  ...portion(-0.23, COUNTER, FRONT - 0.06),
  cyl(0.032, 0.035, 0.12, '#ff5a4a', [0.27, COUNTER + 0.06, FRONT - 0.03], 8),
  cyl(0.032, 0.035, 0.12, '#fff3c9', [0.36, COUNTER + 0.06, FRONT - 0.04], 8),
  nub([0.27, COUNTER + 0.135, FRONT - 0.03], [0.018, 0.026, 0.018], '#ff5a4a'),
  nub([0.36, COUNTER + 0.135, FRONT - 0.04], [0.018, 0.026, 0.018], '#ffb52e'),
];

/** The pointed roof, striped at its edge, with the chimney through its back. */
function roof() {
  const four = new THREE.CylinderGeometry(0.03, 0.79, 0.5, 4).rotateY(Math.PI / 4).translate(0, 1.36, 0);
  const red = role('roof1');
  return [
    paintFlat(facets(four), red),
    box(1.1, 0.03, 1.1, 0.008, DARK, [0, 1.115, 0]),
    ...flaps([-0.55, 0.55], [0.55, 0.55], 1.1, 9, [red, role('roof2')]),
    ...flaps([0.55, -0.55], [-0.55, -0.55], 1.1, 9, [red, role('roof2')]),
    ...flaps([0.55, 0.55], [0.55, -0.55], 1.1, 9, [red, role('roof2')]),
    ...flaps([-0.55, -0.55], [-0.55, 0.55], 1.1, 9, [red, role('roof2')]),
    box(0.13, 0.62, 0.13, 0.02, '#c78d5c', [0.3, 1.5, -0.28]),
    box(0.17, 0.05, 0.17, 0.012, '#8a5a34', [0.3, 1.82, -0.28]),
  ];
}

/** The great bag of chips: red with a white band, and long chips that stick out. */
function bag() {
  const body = new THREE.CylinderGeometry(0.23, 0.14, 0.4, 4).rotateY(Math.PI / 4).scale(1, 1, 0.66).translate(0, 1.76, 0);
  const band = new THREE.CylinderGeometry(0.2, 0.18, 0.09, 4).rotateY(Math.PI / 4).scale(1.03, 1, 0.7).translate(0, 1.79, 0);
  return [
    paintFlat(facets(body), '#ff5a4a'),
    paintFlat(facets(band), TOP),
    ...Array.from({ length: 11 }, (_, i) => {
      const x = (i - 5) * 0.027;
      const high = 0.3 - Math.abs(i - 5) * 0.018 + (i % 3) * 0.04;
      return box(0.036, high, 0.036, 0.008, i % 2 ? CHIP : '#ffe08a', [0, high / 2, 0]).rotateZ(-x * 1.1).translate(x, 1.9, (i % 3 - 1) * 0.04);
    }),
  ];
}

const picture = () => mesh([
  cyl(0.036, 0.02, 0.07, '#ff5a4a', [0, -0.035, 0], 8).scale(1, 1, 0.3),
  ...[-2, -1, 0, 1, 2].map((k) => box(0.012, 0.07, 0.008, 0.003, '#ffb52e', [k * 0.015, 0.028 - Math.abs(k) * 0.006, 0.004])),
]);

const still = () => group(
  mesh([
    ...walls(),
    ...counter(),
    ...[-1, 1].map((s) => cyl(0.024, 0.026, 1.1, role('post'), [0.44 * s, 0.55, FRONT - 0.03], 8)),
    ...inside(),
    ...roof(),
    ...bag(),
  ]),
  board(-0.44, 0.7, FRONT + 0.005, picture(), DARK),
  rim([[-0.55, 1.12, 0.55, 0], [-0.27, 1.12, 0.55, 0], [0, 1.12, 0.55, 0], [0.27, 1.12, 0.55, 0], [0.55, 1.12, 0.55, 0]]),
  rim([[0.55, 1.12, 0.55, 0.25], [0.55, 1.12, 0, 0.25], [0.55, 1.12, -0.55, 0.25]]),
  rim([[-0.55, 1.12, -0.55, 0.75], [-0.55, 1.12, 0, 0.75], [-0.55, 1.12, 0.55, 0.75]]),
  ...[-1, 1].map((s) => postPoint(0.44 * s, 0.9, FRONT - 0.03)),
  frontPoint(-0.31, 0.16, FRONT + 0.005),
  topPoint(0, 1.62, 0.24, 0.12),
  footPoint(0.32, 0.42),
  footPoint(-0.32, 0.42),
);

/** Three puffs of steam that rise from the chimney and grow, `p` of one round. */
function steam(p) {
  return group(mesh([0, 1, 2].map((k) => {
    const s = (p + k / 3) % 1;
    const r = 0.035 + s * 0.05;
    const size = s < 0.85 ? r : r * (1 - (s - 0.85) * 5);
    return ball([0.3 + Math.sin(s * 5) * 0.04, 1.9 + s * 0.4, -0.28], [size, size * 0.85, size], '#f2f8fc');
  })));
}

const lit = () => lights(
  [-3, -2, -1, 0, 1, 2, 3].map((i) => [i * 0.155, 1.02 - (i % 2 ? 0.02 : 0), 0.575]),
);

export default stallModel({
  name: 'chips',
  still,
  gateOf: (open) => gate(open, WALL, TOP),
  shutterOf: (down) => shutter(down, 1.0, 0.42, FRONT - 0.075, TOP, DARK),
  lit,
  moving: steam,
  count: 8,
  ride: { big: 2.4 },
});
