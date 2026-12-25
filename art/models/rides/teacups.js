/**
 * @file The teacups (docs/rides/teacups.md). What stands still: the ring with its lamps, the plain disc of the turning
 * floor (round, so that only its pattern is seen to turn), the teapot on its stand, the fence and the booth. What
 * moves is drawn live from its shape: the pattern of the floor, the cups and the lid of the pot.
 * The places and measures come from render/rides/teacups.js, so that nobody walks or sits through anything.
 */
import * as THREE from 'three';
import {
  ball, cone, cyl, floor, footPoint, glowing, group, lamp, mesh, nub, paintFlat, ringRim, rod, role, topPoint,
} from '../../kit/index.js';
import { lotOf } from '../../../src/render/rides/form.js';
import { CUPS, POSITIONS } from '../../../src/render/rides/teacups.js';
import teacups from '../../../src/shared/catalog/rides/teacups.js';
import { around, booth, gate, run } from './form.js';

const TAU = Math.PI * 2;
const WHITE = '#ffffff';

/**
 * A surface of rotation through [radius, height] points, from `from` to `to` (0 to 1 round, 0 at +z). Going up it looks
 * outwards, going down inwards, going in towards the middle it looks up.
 */
function lathe(points, colour, n = 20, from = 0, to = 1) {
  const g = new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), Math.max(1, Math.round(n * (to - from))),
    from * TAU, (to - from) * TAU);
  return paintFlat(g, colour);
}

/** Each pair of points apart, so that the edges between them stay sharp. */
const faces = (points, colour, n, from, to) => points.slice(1).map((p, i) => lathe([points[i], p], colour, n, from, to));

/** A small round knob of few triangles. */
const knob = (c, r, colour) => ball(c, [r, r, r], colour, { seg: [6, 4] });

/* ------------------------------------------------------------------ a cup */

/** The colour of each cup: pink, blue and yellow, which paint and themes change. */
const CUP = ['cloth', 'car1', 'trim'];
const WALL = CUPS.thick;
const { deck, saucer, saucerTop, stepTop, sill, rim, wide, door } = CUPS;

/** The bowl under the sill, all the way round. */
const BOWL = [[0.17, 0.26], [0.3, 0.3], [0.41, 0.37], [0.47, sill]];
/** The wall above the sill, which the door is cut into. */
const UPPER = CUPS.bowl;
const inner = (points) => points.map(([r, h]) => [r - WALL, h]).reverse();

/** A part of the upper wall from `from` to `to` round, with its inside and its white rim. */
const wall = (from, to, c) => [
  ...faces(UPPER, role(CUP[c]), 60, from, to),
  ...faces(inner(UPPER), role(CUP[c], 'light'), 60, from, to),
  ...faces([[wide + 0.022, rim - 0.022], [wide + 0.022, rim + 0.022], [wide - WALL - 0.012, rim + 0.022]], WHITE, 60, from, to),
];

const cutEdge = (turn, c) => [
  [wide - WALL / 2, rim],
  [0.47 - WALL / 2, sill],
].map(([r, h]) => knob([Math.sin(turn * TAU) * r, h, Math.cos(turn * TAU) * r], 0.028, h === rim ? WHITE : role(CUP[c], 'dark')));

/**
 * The little door: the piece of wall that was cut out, a leaf just outside the wall. It is a part of its own, which
 * slides round the cup to open, so that it sticks out nowhere where somebody walks or sits.
 */
function doorOf(c) {
  const piece = mesh([...wall(-door / 2, door / 2, c), knob([0.08, 0.66, wide + 0.016], 0.024, '#ffd23e')]);
  piece.scale.set(1.045, 1, 1.045);
  return group(piece);
}

/**
 * The floor of a cup and the wheel that stands still in the middle of it, for everybody's paws. In one piece, so
 * that the smaller shapes of the park keep the wheel: a loose piece of this size would be the first to go.
 */
const hub = () => [
  lathe([[0.42, 0.34], [0.045, 0.34]], role('base'), 8),
  ...faces([[0.045, 0.34], [0.04, CUPS.wheelTop - 0.035]], role('post', 'dark'), 8),
  ...faces([[0.04, CUPS.wheelTop - 0.035], [CUPS.wheel, CUPS.wheelTop - 0.03], [CUPS.wheel, CUPS.wheelTop]], '#c78d5c', 8),
  ...faces([[CUPS.wheel, CUPS.wheelTop], [0.001, CUPS.wheelTop + 0.012]], '#ffd23e', 8),
];

/**
 * The big round handle, across from the door: a flat loop with a hole in it, [from the middle, height]. Flat and
 * thick, not a thin rod: the smaller shapes of the park keep it, and it still reads as a handle there.
 */
function handle(colour) {
  const line = (points) => points.map(([r, h]) => new THREE.Vector2(r, h));
  const loop = new THREE.Shape(line([[0.51, 0.73], [0.66, 0.73], [0.66, 0.52], [0.6, 0.42], [0.44, 0.39], [0.47, 0.48], [0.51, 0.6]]));
  loop.holes.push(new THREE.Path(line([[0.545, 0.67], [0.6, 0.67], [0.6, 0.54], [0.53, 0.49]])));
  const g = new THREE.ExtrudeGeometry(loop, { depth: 0.09, bevelEnabled: false });
  return paintFlat(g.translate(0, 0, -0.045).rotateY(Math.PI / 2), colour);
}

/** A cup with its saucer, the opening for its door looking to +z. */
function cup(c) {
  const colour = CUP[c];
  const body = mesh([
    /* the saucer, which turns with the cup */
    ...faces([[saucer - 0.06, deck], [saucer, saucerTop]], '#d3dadd', 56),
    ...faces([[saucer, saucerTop], [saucer - 0.05, saucerTop + 0.012], [0.001, saucerTop + 0.012]], WHITE, 56),
    /* the bowl, its floor and the round bench in it */
    ...faces(BOWL, role(colour), 52),
    ...hub(),
    ...faces([[0.44, sill], [0.165, sill], [0.165, 0.34]], role('post'), 40),
    ...wall(door / 2, 1 - door / 2, c),
    ...cutEdge(door / 2, c),
    ...cutEdge(-door / 2, c),
    /* the step up to the door: a ledge that grows out of the bowl, in the colour of the cup */
    ...faces([[0.3, saucerTop], [wide + 0.06, stepTop - 0.04], [wide + 0.06, stepTop], [0.4, stepTop]], role(colour, 'dark'), 48, -door / 2, door / 2),
    handle(role(colour)),
    /* white spots, so that its turning shows */
    ...[0.22, 0.36, 0.64, 0.78].map((a) => knob([Math.sin(a * TAU) * 0.515, 0.6, Math.cos(a * TAU) * 0.515], 0.045, WHITE)),
  ]);
  return group(body);
}

/** A cup of each colour, `c0` to `c2`, and its door, `d0` to `d2`. */
const cups = Object.fromEntries(CUP.map((_, c) => [`c${c}`, () => cup(c)]));
const doors = Object.fromEntries(CUP.map((_, c) => [`d${c}`, () => doorOf(c)]));

/* ------------------------------------------------------------------ the pattern of the floor */

/**
 * Three stripes between the cups, and beside each cup a mark in its colour. Built with the cups at their places of
 * the first round.
 */
const pattern = () => group(mesh([
  ...[0, 1, 2].map((i) => {
    const stripe = new THREE.PlaneGeometry(0.075, 1.02).rotateX(-Math.PI / 2).translate(0, deck + 0.006, 0.82);
    return paintFlat(stripe.rotateY((i / 3) * TAU), '#fff8ea');
  }),
  ...CUP.map((colour, c) => {
    const a = (POSITIONS[c] + 0.1) * TAU;
    return paintFlat(new THREE.CircleGeometry(0.095, 10).rotateX(-Math.PI / 2).translate(Math.sin(a) * 1.26, deck + 0.009, Math.cos(a) * 1.26), role(colour));
  }),
]));

/* ------------------------------------------------------------------ the pot */

/** The body of the teapot, from its foot to its mouth. */
const POT = [[0.16, 0.95], [0.3, 1.0], [0.37, 1.13], [0.375, 1.22], [0.3, 1.42], [0.19, 1.55], [0.14, 1.6]];
const pot = () => {
  const grip = [[-0.31, 1.52, 0], [-0.55, 1.56, 0], [-0.57, 1.45, 0], [-0.3, 1.4, 0]];
  const spout = [[0.3, 1.36, 0], [0.47, 1.45, 0], [0.54, 1.57, 0], [0.62, 1.66, 0]];
  return mesh([
    /* the stand */
    cyl(0.13, 0.15, 0.05, role('car2', 'dark'), [0, deck + 0.025, 0], 20),
    cyl(0.09, 0.105, 0.8, role('car2', 'dark'), [0, deck + 0.42, 0], 16),
    cyl(0.24, 0.16, 0.05, role('trim'), [0, 0.95, 0], 24),
    ...faces(POT, WHITE, 36),
    lathe([[0.001, 0.95], [0.16, 0.95]], WHITE, 24),
    lathe([[0.14, 1.6], [0.001, 1.6]], WHITE, 24),
    rod(grip, 0.034, role('trim'), 14),
    rod(spout, 0.048, role('trim'), 14),
    nub([0.62, 1.66, 0], [0.04, 0.03, 0.04], role('trim', 'dark')),
    /* flowers round its belly */
    ...Array.from({ length: 6 }, (_, i) => {
      const a = ((i + 0.5) / 6) * TAU;
      return nub([Math.sin(a) * 0.33, 1.34, Math.cos(a) * 0.33], [0.055, 0.055, 0.055], role('cloth'));
    }),
    /* the row of lamps */
    ...Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU;
      return nub([Math.sin(a) * 0.38, 1.17, Math.cos(a) * 0.38], [0.028, 0.028, 0.028], glowing('#ffe08a'));
    }),
  ]);
};

/* ------------------------------------------------------------------ the floor and the ring */

/** The turning floor: a plain round disc, and a dark gap round it. */
const disc = () => floor(mesh([
  lathe([[CUPS.floor, deck], [0.001, deck]], role('car2'), 72),
  lathe([[CUPS.floor, 0.02], [CUPS.floor, deck]], role('car2', 'dark'), 72),
  lathe([[CUPS.floor + 0.02, deck - 0.05], [CUPS.floor, deck - 0.05]], '#2f4767', 72),
]));

/** The still ring round it, with lamps on its outer side, where nobody steps. */
const LAMPS = 12;
const ring = () => floor(mesh([
  lathe([[CUPS.ring, deck], [CUPS.floor + 0.02, deck]], '#d3dadd', 72),
  lathe([[CUPS.floor + 0.02, deck], [CUPS.floor + 0.02, deck - 0.05]], '#aab6bd', 72),
  lathe([[CUPS.ring, 0], [CUPS.ring, deck]], '#aab6bd', 72),
  ...Array.from({ length: LAMPS }, (_, i) => {
    const a = ((i + 0.5) / LAMPS) * TAU;
    return nub([Math.sin(a) * (CUPS.ring + 0.006), 0.07, Math.cos(a) * (CUPS.ring + 0.006)], [0.028, 0.028, 0.028], glowing('#ffe08a'));
  }),
]));

const glows = () => Array.from({ length: 4 }, (_, i) => {
  const a = ((i + 0.5) / 4) * TAU;
  return lamp(Math.sin(a) * CUPS.ring, 0.1, Math.cos(a) * CUPS.ring, 0.7);
});

const still = () => group(
  ring(),
  disc(),
  pot(),
  ...glows(),
  lamp(0, 1.17, 0, 1.1),
  around(teacups),
  booth(teacups),
  ringRim(0.4, 1.2, 12),
  topPoint(0, 1.62, 0, 0.3),
  footPoint(-1.45, -1.45),
  footPoint(-1.45, 0),
);

/**
 * The same as a shape, to be seen from further off: the fence is a rail with posts at its corners, so that it does not
 * fall apart into loose sticks at the smaller sizes. A picture of another side draws it from the fence piece instead.
 */
const rails = () => {
  const { left, right, back, front, door: inAt, exit: outAt, booth: [bx, bz] } = lotOf(teacups);
  const lines = [
    [[left, back], [bx - 0.22, back]], [[right, bz + 0.22], [right, front]], [[left, back], [left, front]],
    [[outAt[0] + 0.2, front], [inAt[0] - 0.2, front]],
  ];
  const rail = ([a, b]) => mesh([
    rod([[a[0], 0.3, a[1]], [b[0], 0.3, b[1]]], 0.035, role('post'), 1),
    ...[a, b].map(([x, z]) => cyl(0.045, 0.045, 0.36, role('post'), [x, 0.18, z], 5)),
  ]);
  return group(...lines.map((line) => run(line[0], line[1], rail(line))), gate(inAt, front, 'in'), gate(outAt, front, 'out'));
};

const plain = () => group(ring(), disc(), pot(), rails(), booth(teacups));

/** The lid of the pot, on its own foot, so that it can nod. */
const lid = () => group(mesh([
  cyl(0.17, 0.17, 0.03, role('roof1', 'dark'), [0, 0.03, 0], 12),
  cone(0.16, 0.14, role('roof1'), [0, 0.11, 0], 12),
  knob([0, 0.22, 0], 0.052, role('trim')),
]));

export default [
  { name: 'teacups', set: 'meadow', casts: true, ride: { big: 1.5 }, frames: { e: still }, shapes: { e: plain } },
  { name: 'teacups-cup', set: 'meadow', outline: false, live: true, ride: { big: 1, keep: 110, cap: [500, 180, 80] }, frames: {}, shapes: cups },
  { name: 'teacups-door', set: 'meadow', outline: false, live: true, frames: {}, shapes: doors },
  { name: 'teacups-floor', set: 'meadow', outline: false, live: true, frames: {}, shapes: { e: pattern } },
  { name: 'teacups-lid', set: 'meadow', outline: false, live: true, frames: {}, shapes: { e: lid } },
];
