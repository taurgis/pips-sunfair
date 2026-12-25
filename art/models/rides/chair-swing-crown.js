/**
 * @file The crown of the chair swing (docs/rides/chair-swing.md): its own point is in the middle, as high as the hooks.
 * A wide drum of blue boards with clouds, a yellow scalloped edge and a dome of petals with a swallow flying on top;
 * underneath, a painted sky, arms to the hooks, lamps, and the sleeve that slides over the tower. All one piece.
 */
import * as THREE from 'three';
import { glowing, group, mesh, role } from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';
import { CHAIRS, FIRST, HOOKS } from '../../../src/render/rides/chair-swing.js';
import { barOf, facesOf, gemOf } from './faces.js';

const BULB = glowing('#ffe06b');
const SKY = '#8fdcf2';
const TAU = Math.PI * 2;
/** How far out it reaches, how high its boards are above the hooks, and its roof. */
export const CROWN = Object.freeze({ radius: 1.25, ceiling: 0.07, boards: 0.3, top: 0.66, sides: 16 });

const ring = (a, r, y) => [Math.sin(a * TAU) * r, y, Math.cos(a * TAU) * r];

/** A flat disc on a board: its middle at turn `a`, height `y`, standing out from the board. */
function patch(a, y, r, out, colour, n = 5) {
  const [sin, cos] = [Math.sin(a * TAU), Math.cos(a * TAU)];
  const at = (u, v) => [sin * out + cos * u, y + v, cos * out - sin * u];
  const rim = Array.from({ length: n }, (_, i) => at(Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r));
  return lit(facesOf([[rim, [sin, 0, cos]]], colour), [sin, cos]);
}

/** Lights an upright face as if it leaned back, so that what is white stays white on the side in the shade too. */
function lit(geometry, [sin, cos]) {
  const normal = geometry.attributes.normal;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, sin * 0.45, 0.89, cos * 0.45);
  return geometry;
}

/** The boards all round: blue sky with a white cloud on each, and a yellow scalloped edge that hangs from them. */
function boards() {
  const { radius, ceiling, boards: high, sides } = CROWN;
  const sky = [];
  const hems = [];
  const extras = [];
  const flat = radius * Math.cos(TAU / sides / 2);
  for (let i = 0; i < sides; i++) {
    const [a, b, mid] = [i / sides, (i + 1) / sides, (i + 0.5) / sides];
    const out = ring(mid, 1, 0);
    sky.push([[ring(a, radius, ceiling), ring(b, radius, ceiling), ring(b, radius, high), ring(a, radius, high)], out]);
    hems.push([[ring(a, radius + 0.008, ceiling + 0.02), ring(mid, radius + 0.008, ceiling - 0.11), ring(b, radius + 0.008, ceiling + 0.02)], out]);
    const y = (ceiling + high) / 2 + 0.01;
    extras.push(patch(mid, y + 0.018, 0.092, flat + 0.012, '#ffffff'),
      patch(mid - 0.015, y - 0.02, 0.07, flat + 0.016, '#ffffff'), patch(mid + 0.016, y - 0.016, 0.076, flat + 0.02, '#ffffff'));
  }
  return [facesOf(sky, role('car1')), facesOf(hems, role('trim')), ...extras];
}

/** The roof: a round dome, in yellow and coral petals by turns, with a ball of gold on top. */
function roof() {
  const { radius, boards: high, sides } = CROWN;
  const steps = [[radius + 0.05, high], [0.98, 0.47], [0.6, 0.59], [0.2, 0.65]];
  const petals = [[], []];
  for (let i = 0; i < sides; i++) {
    const [a, b] = [i / sides, (i + 1) / sides];
    const out = ring((a + b) / 2, 1, 0);
    for (let k = 0; k + 1 < steps.length; k++) {
      const [[r0, y0], [r1, y1]] = [steps[k], steps[k + 1]];
      petals[i % 2].push([[ring(a, r0, y0), ring(b, r0, y0), ring(b, r1, y1), ring(a, r1, y1)], [out[0], 2, out[2]]]);
    }
    petals[i % 2].push([[ring(a, 0.2, 0.65), ring(b, 0.2, 0.65), [0, 0.66, 0]], [0, 1, 0]]);
  }
  return [facesOf(petals[0], role('trim')), facesOf(petals[1], role('roof1'))];
}

/** A flat shape on the ceiling, looking down: corners as [x, z], a little under it. */
const painted = (list, colour, under) => facesOf(list.map((corners) => [corners.map(([x, z]) => [x, CROWN.ceiling - under, z]), [0, -1, 0]]), colour);
const disc = (x, z, r, n) => Array.from({ length: n }, (_, i) => [x + Math.sin((i / n) * TAU) * r, z + Math.cos((i / n) * TAU) * r]);

/** The painted sky: what who rides sees when they look up. */
function ceiling() {
  const { radius, sides } = CROWN;
  const sky = [disc(0, 0, radius, sides)];
  const sun = [disc(0.55, 0.32, 0.17, 8)];
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) / 8) * TAU;
    const at = (turn, r) => [0.55 + Math.sin(turn) * r, 0.32 + Math.cos(turn) * r];
    return [at(a - 0.18, 0.2), at(a, 0.29), at(a + 0.18, 0.2)];
  });
  const clouds = [[-0.6, 0.35], [0.1, -0.68], [-0.45, -0.45]].flatMap(([x, z]) => [
    disc(x, z, 0.14, 6), disc(x + 0.14, z + 0.02, 0.1, 6), disc(x - 0.13, z + 0.03, 0.09, 6),
  ]);
  const birds = [[0.62, -0.4], [0.1, 0.66], [-0.66, -0.06]].flatMap(([x, z]) => [
    [[x - 0.11, z - 0.05], [x, z], [x - 0.02, z + 0.03]], [[x + 0.11, z - 0.05], [x + 0.02, z + 0.03], [x, z]],
  ]);
  return [painted(sky, SKY, 0), painted([...sun, ...rays], '#ffd34d', 0.006), painted(clouds, '#f2f8fc', 0.008), painted(birds, '#415263', 0.01)];
}

/** An arm from the middle to each hook, the hooks, and lamps round the edge and under the sky. */
function arms() {
  return Array.from({ length: CHAIRS }, (_, i) => {
    const a = FIRST + i / CHAIRS;
    return [
      barOf(ring(a, 0.16, 0.035), ring(a, HOOKS.radius, 0.012), 0.02, 4, role('post')),
      gemOf(ring(a + 0.5 / CHAIRS, 0.72, CROWN.ceiling - 0.04), 0.03, BULB),
    ];
  }).flat();
}

const lamps = () => Array.from({ length: CROWN.sides }, (_, i) => gemOf(ring((i + 0.5) / CROWN.sides, CROWN.radius + 0.02, CROWN.ceiling - 0.12), 0.06, BULB));

/** The sleeve over the tower: long enough that no gap shows when the crown is up. */
function sleeve() {
  const tube = new THREE.CylinderGeometry(0.17, 0.17, HOOKS.rise + 0.16, 8, 1, true).translate(0, CROWN.ceiling - (HOOKS.rise + 0.16) / 2, 0);
  return [paintFlat(tube, role('post'))];
}

/** A body part of the swallow: a ball, stretched. */
function ball([x, y, z], [w, h, d], colour, detail = 0) {
  return paintFlat(new THREE.IcosahedronGeometry(1, detail).scale(w, h, d).translate(x, y, z), colour);
}

/** A flat part of the swallow, seen from above and from below. */
const feather = (corners, colour) => [facesOf([[corners, [0, 1, 0]]], colour), facesOf([[[...corners].reverse(), [0, -1, 0]]], colour)];

const BLUE = '#3f74c8';
const WHITE = '#ffffff';
const CORAL = '#ff6a55';
/** How large the swallow is, how high above the hooks it flies on its stick, and how far its nose points up. */
const BIRD = Object.freeze({ big: 1.45, at: 1.1, nose: 0.4 });

/** A wing, raised to its tip, with a white bar; `s` its side. */
const wing = (s) => [
  ...feather([[0.07 * s, 0.02, 0.1], [0.31 * s, 0.13, 0.03], [0.58 * s, 0.24, -0.2], [0.26 * s, 0.08, -0.08], [0.07 * s, 0.01, -0.08]], BLUE),
  ...feather([[0.11 * s, 0.046, 0.05], [0.32 * s, 0.139, -0.01], [0.32 * s, 0.136, -0.065], [0.11 * s, 0.044, -0.02]], WHITE),
];

/** One of the two points of the forked tail. */
const tail = (s) => feather([[0, 0.01, -0.15], [0.07 * s, 0.03, -0.19], [0.22 * s, 0.07, -0.52], [0.02 * s, 0.02, -0.28]], BLUE);

/** The beak, seen from above and from below. */
const beak = () => [
  facesOf([[[[-0.026, 0.05, 0.235], [0.026, 0.05, 0.235], [0, 0.04, 0.33]], [0, 1, 0]]], '#f2a02c'),
  facesOf([[[[0.026, 0.05, 0.235], [-0.026, 0.05, 0.235], [0, 0.018, 0.33]], [0, -1, 0]]], '#f2a02c'),
];

/** The swallow that flies on top and goes round with it: wings spread, forked tail, a coral throat, a white belly. */
function swallow() {
  const parts = [
    ball([0, 0, -0.01], [0.11, 0.1, 0.21], BLUE, 1), ball([0, -0.04, 0.02], [0.096, 0.075, 0.175], WHITE),
    ball([0, 0.05, 0.16], [0.09, 0.086, 0.09], BLUE), ball([0, 0, 0.19], [0.072, 0.058, 0.062], CORAL),
    ...[1, -1].flatMap((s) => [
      ball([0.066 * s, 0.072, 0.2], [0.028, 0.032, 0.028], WHITE), ball([0.085 * s, 0.075, 0.217], [0.014, 0.018, 0.014], '#1d2433'),
      ...wing(s), ...tail(s),
    ]),
    ...beak(),
  ];
  for (const part of parts) part.rotateX(-BIRD.nose).scale(BIRD.big, BIRD.big, BIRD.big).translate(0, BIRD.at, 0);
  return [barOf([0, 0.64, 0], [0, BIRD.at - 0.1, 0], 0.024, 5, role('post')), gemOf([0, 0.7, 0], 0.07, role('trim')), ...parts];
}

const crown = () => group(mesh([...boards(), ...roof(), ...ceiling(), ...arms(), ...lamps(), ...sleeve(), ...swallow()]));

export default {
  name: 'chair-swing-crown', set: 'chair-swing', live: true, outline: false, casts: true, ride: { keep: 1300 }, frames: {}, shapes: { e: crown },
};
