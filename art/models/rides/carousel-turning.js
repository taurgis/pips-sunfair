/**
 * @file The two large parts of the carousel that turn (docs/rides/carousel.md): the floor, and the roof with its
 * boards, shields, lamps, arms and cranks. Both are live parts, drawn from their shapes, so they are made of few
 * flat faces that are kept at every size: a thinned-out board would lose its shield and lamp.
 */
import * as THREE from 'three';
import { glowing, group, mesh, paintFlat, role, striped } from '../../kit/index.js';
import { CAROUSEL } from '../../../src/render/rides/carousel.js';
import { onRing } from '../../../src/render/rides/form.js';

const TAU = Math.PI * 2;
const GOLD = role('trim');
const LAMP = glowing('#ffe08a');
export const BOARDS = 18;
/** The turns of the seven places, as the floor stands at rest. */
const PLACES = Array.from({ length: CAROUSEL.places }, (_, i) => CAROUSEL.first + i / CAROUSEL.places);

/** Flat faces in one colour: each a list of corners [x, y, z] against the clock as seen, fanned from the first. */
export function faces(colour, ...polygons) {
  const points = polygons.flatMap((corners) => corners.slice(1, -1).flatMap((c, i) => [corners[0], c, corners[i + 2]]).flat());
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.computeVertexNormals();
  return paintFlat(g, colour);
}

/** The corner at turn `a`, radius `r`, height `y`. */
const corner = (a, r, y) => [onRing(a, r)[0], y, onRing(a, r)[1]];

/** A point on the face that looks outward at turn `a`: `across` to the side, `up`, `out` from the middle. */
const outward = (a, r, [across, up, out = 0]) => {
  const [x, z] = onRing(a, r + out);
  return [x + Math.cos(a * TAU) * across, up, z - Math.sin(a * TAU) * across];
};

/** A small solid diamond: eight faces, for a lamp or a gold knob. */
const jewel = ([x, y, z], r, colour, shape = THREE.OctahedronGeometry) => paintFlat(new shape(r).translate(x, y, z), colour);

/** A ring of `n` faces between two circles, level or upright. */
const ring = (n, inner, low, outer, high, colour) => faces(colour, ...Array.from({ length: n }, (_, i) => [
  corner(i / n, inner, low), corner((i + 1) / n, inner, low), corner((i + 1) / n, outer, high), corner(i / n, outer, high),
]));

/** The floor that turns: wedges of two shades with a gold seam at every place, and a red rim with gold knobs. */
export function floorDisk() {
  const [r, y] = [CAROUSEL.floor, CAROUSEL.deck];
  const wedges = BOARDS * 2;
  const wedge = (i) => [[0, y, 0], corner(i / wedges, r - 0.05, y), corner((i + 1) / wedges, r - 0.05, y)];
  const half = (parity) => Array.from({ length: BOARDS }, (_, i) => wedge(i * 2 + parity));
  const seam = (a) => [[-0.015, 0.3], [0.015, 0.3], [0.015, r - 0.06], [-0.015, r - 0.06]].map(([across, out]) => outward(a, out, [across, y + 0.003]));
  return group(mesh([
    faces(role('base', 'light'), ...half(0)),
    faces(role('base'), ...half(1)),
    faces(GOLD, ...PLACES.map((a) => seam(a).reverse())),
    ring(wedges, r, y, r - 0.05, y, role('roof1')),
    ring(wedges, r, y - 0.12, r, y, role('roof1')),
    ...Array.from({ length: BOARDS }, (_, i) => jewel(corner(i / BOARDS, r + 0.005, y - 0.06), 0.04, GOLD, THREE.TetrahedronGeometry)),
  ]));
}

/** One board of the edge with its round shield, and the lamp under it. */
function board(i) {
  const a = (i + 0.5) / BOARDS;
  const half = (TAU * CAROUSEL.roof) / BOARDS / 2 - 0.01;
  const [r, low] = [CAROUSEL.roof, CAROUSEL.boards];
  const face = (list) => list.map((point) => outward(a, r, point));
  const round = (radius, out, n) =>
    face(Array.from({ length: n }, (_, k) => [-Math.sin((k / n) * TAU) * radius, low + 0.17 + Math.cos((k / n) * TAU) * radius, out]));
  const colour = i % 2 ? role('roof2') : role('car1');
  const edge = () => face([[-half, low + 0.31], [-half, low + 0.02], [0, low - 0.035], [half, low + 0.02], [half, low + 0.31], [0, low + 0.36]]);
  return [
    faces(colour, edge()),
    faces(colour, edge().reverse()), // its back, for who looks out from a seat
    faces(GOLD, round(0.09, 0.012, 6)),
    faces(role('roof1'), round(0.045, 0.02, 4)),
    jewel(outward(a, r, [0, low - 0.085, 0.01]), 0.062, LAMP, THREE.TetrahedronGeometry),
  ];
}

/** Under the roof: seven arms, a crank for each horse, and lamps along the arms. Seen on the ride along. */
function underneath() {
  const y = CAROUSEL.arms;
  return PLACES.flatMap((a) => {
    const beam = (dy) => [outward(a, 0, [-0.025, y + dy]), outward(a, CAROUSEL.roof - 0.08, [-0.025, y + dy]),
      outward(a, CAROUSEL.roof - 0.08, [0.025, y]), outward(a, 0, [0.025, y])];
    const wheel = Array.from({ length: 6 }, (_, k) => {
      const [u, v] = onRing(k / 6, 0.08);
      const [x, z] = onRing(a, CAROUSEL.ring);
      return [x + u, y - 0.04, z + v];
    });
    return [
      faces(role('post'), beam(0.03).reverse(), beam(-0.02).reverse()),
      faces(GOLD, wheel.reverse()),
      ...[0.35, 0.75].map((f) => jewel(corner(a, (CAROUSEL.roof - 0.08) * f, y - 0.06), 0.042, LAMP, THREE.TetrahedronGeometry)),
    ];
  });
}

/** The roof: a pointed cone in stripes with a gold cap, the boards round it, and what is under it. */
export function roof() {
  const base = CAROUSEL.boards + 0.28;
  const height = 0.82;
  const under = Array.from({ length: BOARDS }, (_, i) => corner(i / BOARDS, CAROUSEL.roof - 0.02, base));
  return group(mesh([
    ...striped(CAROUSEL.roof - 0.02, height, base + height / 2, role('roof1'), role('roof2'), BOARDS),
    faces(role('roof2', 'dark'), under.reverse()),
    ring(BOARDS, CAROUSEL.roof, base - 0.02, CAROUSEL.roof - 0.02, base + 0.05, GOLD),
    jewel([0, base + height - 0.01, 0], 0.15, GOLD),
    jewel([0, base + height + 0.13, 0], 0.07, GOLD),
    ...Array.from({ length: BOARDS }, (_, i) => board(i)).flat(),
    ...underneath(),
  ]));
}
