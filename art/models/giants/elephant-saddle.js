/**
 * @file What she carries: a red cloth with a golden edge over her back, and on it the wide basket with its two
 * benches back to back along the aisle, the railing that keeps everybody in, a lantern on each corner and the rope
 * ties (docs/rides/elephant.md). Also the little bridge of the tower. Measures: render/rides/elephant.js.
 */
import * as THREE from 'three';
import { both, box, cyl, glowing, group, lamp, mesh, nub, paintFlat, rod, role, tube } from '../../kit/index.js';
import { BASKET } from '../../../src/render/rides/elephant.js';
import { BODY } from '../../../src/shared/elephant/rig.js';
import { barrelRings } from './elephant-body.js';

/* Red with a golden edge, so that she is known from far (docs/rides/elephant.md). */
const CLOTH = '#e0533d';
const LINING = '#a83a32';
const EDGE = '#ffd35c';
const WOOD = '#c98a4b';
const DARK = '#8a5a32';

/** The ring of the barrel at `z`: middle, half width and up. */
function ringAt(z) {
  const rings = barrelRings(0.3);
  let i = 0;
  while (i < rings.length - 2 && z > rings[i + 1][0]) i++;
  const [a, b] = [rings[i], rings[i + 1]];
  const u = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0])));
  return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u];
}

/** A place on her skin, `a` radians from the top to her left, lifted off by `lift`. */
function onBack(z, a, lift) {
  const [y, w, up] = ringAt(z);
  return [Math.sin(a) * (w + lift), y + Math.cos(a) * (up + lift), z];
}

/** One skin over her back between two lengths along her and two angles from the top, facing out. */
function blanket(back, front, side, colour) {
  const [long, wide] = [12, 24];
  const positions = [];
  const index = [];
  for (let i = 0; i <= long; i++) {
    for (let j = 0; j <= wide; j++) positions.push(...onBack(back + ((front - back) * i) / long, -side + (2 * side * j) / wide, 0.07));
  }
  for (let i = 0; i < long; i++) {
    for (let j = 0; j < wide; j++) {
      const a = i * (wide + 1) + j, b = a + 1, c = a + wide + 1, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return paintFlat(g, colour);
}

/** The cloth: it follows the back and hangs down both sides, with a golden edge and tassels. */
function cloth() {
  const [back, front, side] = [-2.05, 0.3, 1.42];
  const gold = (points, r) => tube({ path: points, steps: 24, ring: 6, radius: () => r, color: (t, th, c) => c.set(EDGE) });
  const edge = (a) => gold(Array.from({ length: 9 }, (_, j) => onBack(back + ((front - back) * j) / 8, a, 0.11)), 0.07);
  const hem = (z) => gold(Array.from({ length: 15 }, (_, i) => onBack(z, -side + (2 * side * i) / 14, 0.11)), 0.07);
  const tassels = [-1.6, -1.0, -0.4, 0.1].flatMap((z) => both((s) => nub(onBack(z, side * 1.06 * s, 0.12), [0.07, 0.12, 0.07], EDGE)));
  return [blanket(back, front, side, CLOTH), edge(side), edge(-side), hem(back), hem(front), ...tassels];
}

/** The floor, the sides and the two benches, in the measures of her body. */
function basket() {
  const { floor, half, back, front, rows, seat } = BASKET;
  const length = front - back;
  const middle = (front + back) / 2;
  const rail = (x0, z0, x1, z1) => [
    rod([[x0, floor + 0.46, z0], [(x0 + x1) / 2, floor + 0.46, (z0 + z1) / 2], [x1, floor + 0.46, z1]], 0.045, EDGE, 6),
    ...Array.from({ length: Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.3) + 1 }, (_, i) => {
      const u = i / Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.3));
      return cyl(0.03, 0.03, 0.46, DARK, [x0 + (x1 - x0) * u, floor + 0.23, z0 + (z1 - z0) * u], 6);
    }),
  ];
  const benchFront = rows[0] + 0.17;
  const benchBack = rows.at(-1) - 0.17;
  const corners = [[1, front], [-1, front], [1, back], [-1, back]];
  return [
    /* A soft saddle pad between the floor and her back. */
    box(half * 1.35, 0.34, length * 0.82, 0.16, LINING, [0, floor - 0.28, middle + 0.12]),
    box(half * 2 + 0.1, 0.16, length + 0.08, 0.05, WOOD, [0, floor - 0.08, middle]),
    box(half * 2 + 0.14, 0.07, length + 0.12, 0.03, DARK, [0, floor - 0.17, middle]),
    /* The benches, each against the aisle side of who sits on it. */
    ...both((s) => [
      box(0.34, 0.09, benchFront - benchBack, 0.03, role('car1'), [s * 0.47, seat - 0.05, (benchFront + benchBack) / 2]),
      box(0.3, 0.14, benchFront - benchBack - 0.1, 0.02, DARK, [s * 0.47, floor + 0.07, (benchFront + benchBack) / 2]),
      box(0.07, 0.3, benchFront - benchBack, 0.03, role('car1', 'dark'), [s * 0.26, seat + 0.14, (benchFront + benchBack) / 2]),
    ]),
    /* The railing: along both sides and across the front; open at the back, where the bridge and the slide are. */
    ...both((s) => rail(half * s, front, half * s, back + 0.55)),
    ...rail(-half, front, half, front),
    ...rail(-half, back, half, back),
    ...corners.flatMap(([s, z]) => [
      cyl(0.04, 0.045, 0.95, DARK, [half * s, floor + 0.47, z], 8),
      box(0.2, 0.22, 0.2, 0.05, glowing('#ffe08a'), [half * s, floor + 1.04, z]),
      cyl(0.02, 0.16, 0.12, role('roof1'), [half * s, floor + 1.21, z], 8),
      nub([half * s, floor + 1.29, z], [0.035, 0.035, 0.035], EDGE),
    ]),
  ];
}

/** Cloth and basket, round the middle of her body. */
export function saddleShape() {
  const inner = group(mesh([...cloth(), ...basket()]), ...both((s) => lamp(BASKET.half * s, BASKET.floor + 1.04, BASKET.front, 0.6)));
  inner.position.set(0, -BODY[0], -BODY[1]);
  return group(inner);
}

/** A drop of water, and a smaller one for the spray between the drops. */
export const dropShape = () => group(mesh([nub([0, 0, 0], [0.07, 0.095, 0.07], '#8fd8f8'), nub([0.02, 0.03, 0.04], [0.025, 0.03, 0.025], '#ffffff')]));
export const sprayShape = () => group(mesh([nub([0, 0, 0], [0.04, 0.05, 0.04], '#d6f1ff')]));

/** The little bridge, from its hinge at the edge of the tower toward her. */
export const bridgeShape = () => group(mesh([
  box(0.8, 0.07, 0.46, 0.02, WOOD, [-0.4, -0.04, 0]),
  ...[-0.14, -0.4, -0.66].map((x) => box(0.05, 0.03, 0.46, 0.01, DARK, [x, 0.005, 0])),
  ...both((s) => rod([[0, 0.34, 0.21 * s], [-0.4, 0.3, 0.21 * s], [-0.78, 0.34, 0.21 * s]], 0.022, EDGE, 6)),
  ...both((s) => cyl(0.022, 0.022, 0.34, DARK, [-0.76, 0.17, 0.21 * s], 6)),
]));
