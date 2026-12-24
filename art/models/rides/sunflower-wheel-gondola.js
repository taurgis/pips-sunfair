/**
 * @file One gondola of the sunflower wheel, with the rod that it hangs from (docs/rides/sunflower-wheel.md): a tub
 * with a rim of petals and both ends open, a cushion for two, and a dome of petals on two thin poles. Its own point
 * is the middle of the rod. And its two little doors, each on its hinge at the floor. Both are drawn live, so they
 * are made of few triangles, and every one of them is kept: `a` to `c` are the three colours, `r` and `l` the doors.
 */
import * as THREE from 'three';
import { group, mesh, role, seat } from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';
import {
  BOWL, COLOURS, CUSHION, DROP, END, hinge, PETAL, rim, RING, ROOF, SEATS,
} from '../../../src/render/rides/sunflower-wheel.js';

const TAU = Math.PI * 2;
const ROLES = ['roof1', 'car1', 'trim'];
const FLOOR_Y = -DROP;
const WALL = 0.03;

/** A point on the rim at height `y`. */
const at = (a, k, y, inset = 0) => {
  const [x, z] = rim(a, k, inset);
  return [x, y, z];
};

/** Flat faces, each a list of corners that turn left as seen from its outside. */
function faces(list, colour) {
  const points = list.flatMap((corners) => corners.slice(2).flatMap((c, i) => [corners[0], corners[i + 1], c].flat()));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return paintFlat(geometry, colour);
}

/** A part of the wall over the arc from `from` to `to`, in `n` flat pieces: outside, inside, the rim and both ends. */
function wall(colour, from, to, n) {
  const bottom = FLOOR_Y + 0.02;
  const high = FLOOR_Y + BOWL.height;
  const out = (a, up) => at(a, up ? 1 : BOWL.foot, up ? high : bottom);
  const within = (a, up) => at(a, up ? 1 : BOWL.foot, up ? high : bottom, WALL);
  const outer = [], inner = [], top = [];
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / n;
    const b = from + ((to - from) * (i + 1)) / n;
    outer.push([out(a, false), out(b, false), out(b, true), out(a, true)]);
    inner.push([within(b, false), within(a, false), within(a, true), within(b, true)]);
    top.push([out(a, true), out(b, true), within(b, true), within(a, true)]);
  }
  const ends = [
    [within(from, false), out(from, false), out(from, true), within(from, true)],
    [out(to, false), within(to, false), within(to, true), out(to, true)],
  ];
  return [faces(outer, role(colour)), faces(inner, role(colour, 'dark')), faces([...top, ...ends], role(colour, 'light'))];
}

/** `n` petals standing on the rim between `from` and `to`, seen from both sides. */
function petals(colour, from, to, n) {
  const high = FLOOR_Y + BOWL.height;
  const half = ((to - from) / n) * 0.36;
  const list = Array.from({ length: n }, (_, i) => from + ((to - from) * (i + 0.5)) / n).flatMap((a) => {
    const tri = [at(a - half, 1, high, WALL / 2), at(a + half, 1, high, WALL / 2), at(a, 1, high + PETAL, WALL / 2)];
    return [tri, [tri[1], tri[0], tri[2]]];
  });
  return faces(list, role(colour, 'light'));
}

/** The floor: the same square with round corners, under the walls. */
function floorBoard() {
  const corners = Array.from({ length: 12 }, (_, i) => at(((i + 0.5) / 12) * TAU, BOWL.foot, FLOOR_Y + 0.04, 0.01));
  return faces([corners], role('base'));
}

/** A round thing of `n` sides without ends: a pole, a rod, the side of a cushion. */
const tube = (radius, length, n, colour) => paintFlat(new THREE.CylinderGeometry(radius, radius, length, n, 1, true), colour);

/** A square cushion, turned a little to look round. */
function cushion(x, z) {
  const top = [0, 1, 2, 3].map((i) => {
    const a = ((i + 0.5) / 4) * TAU;
    return [x + Math.sin(a) * 0.135, FLOOR_Y + CUSHION, z + Math.cos(a) * 0.135];
  });
  const side = top.map((p, i) => {
    const q = top[(i + 1) % top.length];
    return [[p[0], FLOOR_Y + 0.04, p[2]], [q[0], FLOOR_Y + 0.04, q[2]], q, p];
  });
  return [faces([top], '#fff8ea'), faces(side, '#fff3dc')];
}

/** The roof: a dome of eight petals in two shades, with the tip of each hanging at its edge. */
function roof(colour) {
  const eaves = FLOOR_Y + ROOF.eaves;
  const point = (turn, k, up) => [Math.sin(turn * TAU) * BOWL.x * 0.98 * k, eaves + ROOF.rise * up, Math.cos(turn * TAU) * BOWL.y * k];
  const top = point(0, 0, 1);
  return Array.from({ length: 8 }, (_, i) => {
    const [a, b] = [i / 8, (i + 1) / 8];
    const shade = i % 2 ? role(colour, 'light') : role(colour);
    const middle = [(point(a, 1, 0)[0] + point(b, 1, 0)[0]) / 2, eaves - 0.06, (point(a, 1, 0)[2] + point(b, 1, 0)[2]) / 2];
    return faces([
      [point(a, 1, 0), point(b, 1, 0), point(b, 0.72, 0.7), point(a, 0.72, 0.7)],
      [point(a, 0.72, 0.7), point(b, 0.72, 0.7), top],
      [point(b, 1, 0), point(a, 1, 0), middle],
    ], shade);
  });
}

/** The two poles at the front and the back, from the rim up to the rod, and the hinge on it at the side that we see. */
function hanger() {
  const z = BOWL.y + 0.008;
  const length = DROP - BOWL.height + 0.04;
  const front = z + 0.014;
  return [
    ...[-1, 1].map((s) => tube(0.012, length, 3, '#fff3dc').translate(0, -length / 2 + 0.02, s * z)),
    faces([[[-0.035, -0.035, front], [0.035, -0.035, front], [0.035, 0.035, front], [-0.035, 0.035, front]]], role('post')),
  ];
}

function gondola(colour) {
  const sides = [[-END, END], [Math.PI - END, Math.PI + END]];
  const body = mesh([
    floorBoard(),
    ...sides.flatMap(([from, to]) => [...wall(colour, from, to, 3), petals(colour, from, to, 4)]),
    ...SEATS.flatMap(([x, , z]) => cushion(x, z)),
    ...roof(colour),
    ...hanger(),
  ]);
  const seats = SEATS.map(([x, height, z, turn]) => seat(x, height, z, turn));
  return group(body, mesh([tube(0.022, RING * 2, 4, '#d3dadd').rotateX(Math.PI / 2)]), ...seats);
}

/** The door at one end (`side` 1 right, -1 left), shut, about its hinge: `livePart` turns it open. */
function door(colour, side) {
  const [from, to] = side > 0 ? [END, Math.PI - END] : [Math.PI + END, TAU - END];
  const [x, z] = hinge(side);
  return mesh([...wall(colour, from, to, 3), petals(colour, from, to, 3)].map((g) => g.translate(-x, -FLOOR_Y, -z)));
}

const shapes = (make) => Object.fromEntries(COLOURS.flatMap((letter, c) => make(letter, ROLES[c])));
/** Nothing of these may be left out to save triangles: they are few already. */
const ALL = 1000;

export default [
  {
    name: 'sunflower-wheel-gondola',
    set: 'garden',
    live: true,
    outline: false,
    ride: { keep: ALL },
    frames: {},
    shapes: shapes((letter, colour) => [[letter, () => gondola(colour)]]),
  },
  {
    name: 'sunflower-wheel-door',
    set: 'garden',
    live: true,
    outline: false,
    ride: { keep: ALL },
    frames: {},
    shapes: shapes((letter, colour) => [[`${letter}r`, () => door(colour, 1)], [`${letter}l`, () => door(colour, -1)]]),
  },
];
