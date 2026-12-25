/**
 * @file The toilet: a small house with a pitched roof, two doors with a picture, a lamp over each door that shows
 * whether it is free (a round green one) or taken (a square red one), and a basin at the side (docs/rides/stalls.md).
 * The friend who minds it stands in front, between the doors (core/day/stalls.js).
 */
import * as THREE from 'three';
import {
  box, cone, cyl, donut, footPoint, frontPoint, glowing, group, mesh, nub, paintFlat, postPoint, rim, rod, role, topPoint,
} from '../../kit/index.js';
import { bulb, facets } from './stall-parts.js';
import { LEFT_OUT, LIT } from '../../../src/shared/shape.js';

const WALL = '#c6eefb';
const ROOF = role('car1', 'dark');
const TRIM = '#fff8ea';
const WOOD = '#f3d9a8';
/** The front of the house, and the two doors: where their hinges are, at the outer side. */
const FACE = 0.04;
const HINGE = 0.36;
const DOOR = 0.24;

/** The house, open where the doors are: behind each a little toilet in the dark. */
const house = () => [
  box(0.86, 1.08, 0.42, 0.02, WALL, [0, 0.54, -0.23]),
  box(0.9, 0.09, 0.52, 0.02, role('car1'), [0, 0.045, -0.2]),
  ...[-1, 1].flatMap((s) => {
    const x = (HINGE - DOOR / 2) * s;
    return [
      box(DOOR + 0.04, 0.82, 0.02, 0.005, TRIM, [x, 0.42, FACE - 0.038]),
      box(DOOR, 0.78, 0.02, 0.004, '#305777', [x, 0.4, FACE - 0.026]),
      box(0.1, 0.11, 0.02, 0.01, '#ffffff', [x, 0.14, FACE - 0.012]),
      box(0.13, 0.03, 0.03, 0.01, '#e3ecf2', [x, 0.2, FACE - 0.008]),
      cyl(0.03, 0.03, 0.05, '#ffffff', [x + 0.06 * s, 0.4, FACE - 0.012], 10),
    ];
  }),
  // white boards at the corners and between the doors
  ...[-0.415, 0, 0.415].map((x) => box(0.04, 1.08, 0.03, 0.008, TRIM, [x, 0.54, FACE - 0.035])),
];

/** A roof with four slopes and a short ridge, over a white gutter, with a vent at the back. */
function roof() {
  const hip = new THREE.CylinderGeometry(0.42, 0.72, 0.55, 4).rotateY(Math.PI / 4).scale(1, 1, 0.56).translate(0, 1.37, -0.2);
  return [
    paintFlat(facets(hip), ROOF),
    box(1.04, 0.05, 0.62, 0.014, TRIM, [0, 1.085, -0.2]),
    box(0.62, 0.05, 0.08, 0.016, TRIM, [0, 1.655, -0.2]),
    cyl(0.028, 0.028, 0.2, '#9fb0ba', [-0.22, 1.68, -0.28], 8),
    cone(0.06, 0.06, '#5b7a8c', [-0.22, 1.81, -0.28], 10),
  ];
}

/** A window with bars high in the back wall, and a drain pipe down the corner. */
const back = () => [
  box(0.3, 0.18, 0.02, 0.008, '#305777', [0.12, 0.83, -0.443]),
  ...[0.03, 0.12, 0.21].map((x) => box(0.02, 0.2, 0.03, 0.004, TRIM, [x, 0.83, -0.447])),
  box(0.34, 0.025, 0.05, 0.006, TRIM, [0.12, 0.72, -0.447]),
  rod([[-0.36, 1.08, -0.455], [-0.36, 0.1, -0.455]], 0.018, '#9fb0ba', 4),
];

/** The basin at the side: a pillar, a bowl with water, a tap and a towel. */
const basin = () => [
  cyl(0.025, 0.035, 0.27, '#e3ecf2', [0.465, 0.135, -0.04], 10),
  cyl(0.055, 0.035, 0.06, '#ffffff', [0.46, 0.3, -0.04], 14),
  cyl(0.042, 0.042, 0.012, '#8bd3f5', [0.46, 0.328, -0.04], 14),
  rod([[0.445, 0.33, -0.09], [0.445, 0.45, -0.09], [0.46, 0.45, -0.045]], 0.012, '#9fb0ba', 8),
  box(0.02, 0.16, 0.1, 0.008, '#ff9dbb', [0.445, 0.5, -0.24]),
  box(0.03, 0.02, 0.13, 0.006, '#8a5a34', [0.445, 0.59, -0.24]),
];

/** A figure, `size` times the small one: the picture that says what the house is. */
const picture = (x, y, z, colour, size = 1) => [
  nub([x, y + 0.085 * size, z], [0.038 * size, 0.038 * size, 0.012], colour),
  box(0.07 * size, 0.09 * size, 0.018, 0.008, colour, [x, y, z]),
  ...[-0.02, 0.02].map((dx) => box(0.026 * size, 0.055 * size, 0.016, 0.006, colour, [x + dx * size, y - 0.065 * size, z])),
];

/** One door, `open` 0 shut to 1, on the side `s`. It turns on its outer edge and opens to the front. */
function door(s, open) {
  const inward = -s;
  const leaf = group(mesh([
    box(DOOR - 0.012, 0.76, 0.024, 0.008, WOOD, [(DOOR / 2) * inward, 0.39, 0]),
    ...picture((DOOR / 2) * inward, 0.5, 0.016, '#305777', 1.35),
    nub([(DOOR - 0.05) * inward, 0.32, 0.022], [0.018, 0.018, 0.014], '#ffb52e'),
  ]));
  leaf.position.set(HINGE * s, 0, FACE - 0.008);
  leaf.rotation.y = 1.15 * open * s;
  return group(leaf);
}

/** The lamp over a door: a round green one when it is free, a square red one when somebody is in. */
function sign(s, taken) {
  const x = (HINGE - DOOR / 2) * s;
  const shape = taken
    ? [box(0.09, 0.09, 0.03, 0.008, glowing('#ff6a55'), [x, 0.92, FACE - 0.012])]
    : [nub([x, 0.92, FACE - 0.012], [0.05, 0.05, 0.02], glowing('#8bd36f'))];
  return group(mesh([box(0.13, 0.13, 0.02, 0.01, '#5b7a8c', [x, 0.92, FACE - 0.028]), ...shape]));
}

/** A rolled blind in front of both doors, for when nobody minds the house. */
const shutterOf = (down) => group(mesh([-1, 1].flatMap((s) => {
  const x = (HINGE - DOOR / 2) * s;
  const h = 0.8 * down;
  return [
    box(DOOR + 0.02, h, 0.016, 0.004, '#e3ecf2', [x, 0.82 - h / 2, FACE + 0.014]),
    ...Array.from({ length: Math.round(h / 0.1) }, (_, i) => box(DOOR + 0.024, 0.014, 0.02, 0.003, '#5b7a8c', [x, 0.82 - i * 0.1 - 0.09, FACE + 0.016])),
    box(DOOR + 0.06, 0.05, 0.05, 0.012, TRIM, [x, 0.84, FACE + 0.01]),
  ];
})));

/** The round sign with a figure, standing on the gutter over the doors. */
const marker = () => [
  cyl(0.165, 0.165, 0.03, '#3d5a80', [0, 0, 0], 20).rotateX(Math.PI / 2).translate(0, 1.33, 0.13),
  donut(0.165, 0.018, TRIM, [0, 1.33, 0.147]),
  ...picture(0, 1.31, 0.155, '#ffffff', 1.3),
];

const still = () => group(
  mesh([...house(), ...roof(), ...back(), ...basin(), ...marker()]),
  rim([[-0.52, 1.08, 0.11, 0], [-0.26, 1.08, 0.11, 0], [0, 1.08, 0.11, 0], [0.26, 1.08, 0.11, 0], [0.52, 1.08, 0.11, 0]]),
  rim([[0.52, 1.08, -0.51, 0.5], [0, 1.08, -0.51, 0.5], [-0.52, 1.08, -0.51, 0.5]]),
  ...[-0.415, 0.415].map((x) => postPoint(x, 0.95, FACE)),
  frontPoint(0, 1.0, FACE),
  topPoint(0, 1.69, -0.2, 0.3),
  footPoint(0.3, -0.1),
  footPoint(-0.3, -0.1),
);

const lit = () => mesh([-0.45, -0.25, 0.25, 0.45].flatMap((x) => bulb(x, 0.99, 0.12)));

/** `door` and the side and how far; `free` or `taken` and the side. */
const parts = Object.fromEntries([['L', -1], ['R', 1]].flatMap(([side, s]) => [
  ...[0, 0.5, 1].map((open, k) => [`door${side}${k}`, () => door(s, open)]),
  [`free${side}`, () => sign(s, false)],
  [`taken${side}`, () => sign(s, true)],
]));

/** In a picture of another side the doors and signs are put over it, as at the front; the lamps are a picture of their own. */
const marked = (part, ...made) => Object.assign(group(...made), { userData: { part } });

export default {
  name: 'toilet',
  set: 'common',
  frames: { e: still, shut1: () => shutterOf(0.5), shut2: () => shutterOf(1), lit, ...parts },
  shapes: { e: () => group(still(), marked(LEFT_OUT, door(-1, 0), door(1, 0), sign(-1, false), sign(1, false)), marked(LIT, lit())) },
  turned: ['shut1', 'shut2', ...Object.keys(parts)],
  ride: { big: 2.4 },
};
