/**
 * @file What moves of the caterpillar train (docs/rides/caterpillar-train.md), each drawn live from its shape: the head
 * with its feelers and a leaf in its mouth, the neck with the motor, a wagon in two greens with its little feet, the
 * bogie with its wheels and coupling, and the lap bar. All look at +z and stand on the flat ground; the wheels stand on
 * the rail. The lap bar stands on its hinge, so that the ride can swing it open.
 */
import {
  INK, ball, both, cyl, glowing, group, lamp, mesh, role, seat,
} from '../../kit/index.js';
import { block, pea, skin, stick } from './caterpillar-shapes.js';
import { HALF_HEAD, HALF_WAGON, HALF_WIDTH, HINGE, NECK, SEAT, edge } from '../../../src/render/rides/caterpillar-shape.js';
import { RAIL, RAIL_TOP, WHEEL } from '../../../src/render/rides/caterpillar-track.js';

const TAU = Math.PI * 2;
const FOOT = '#ff8f2e';
const METAL = '#5b7a8c';
const WOOD = '#c98f5a';
/** The two greens of the rings, as in the drawing, and the shade inside. */
const GREEN = '#8bd36f';
const LIME = '#c4e86f';
const DEEP = '#4d9a3f';

/** The bottom of a tub, its floor inside, the thickness of its wall and its height at the sides. */
const BOTTOM = 0.19;
export const INSIDE = 0.23;
export const WALL = 0.022;
/** The top of a cushion: under the lowest that a sitting figure reaches, so that nobody sinks into it. */
export const BENCH = SEAT.height - 0.044;
const SIDE = 0.4;
const STEPS = 14;

/** A ring of points round a tub: `inset` smaller all round, at the height `y(a)`. */
const hoop = (inset, y) => Array.from({ length: STEPS + 1 }, (_, i) => {
  const a = (i / STEPS) * TAU;
  const [along, aside] = edge(a, HALF_WAGON - inset, HALF_WIDTH - inset);
  return [-aside, typeof y === 'function' ? y(a) : y, along];
});

/** How high the wall of a wagon is at the angle `a`: a round back behind the seats, a lip in front. */
export const wallOf = (a) => SIDE + 0.29 * Math.max(0, -Math.cos(a)) ** 4 + 0.09 * Math.max(0, Math.cos(a)) ** 8;

/** A tub: the outside, the rim, the inside and the floor. Its underside is never seen. */
function tub(colour, light, dark, top) {
  return [
    skin([hoop(0.05, BOTTOM), hoop(0, 0.29), hoop(0.004, top)], colour),
    skin([hoop(0.004, top), hoop(0.01, (a) => top(a) + 0.014), hoop(WALL, top)], light),
    skin([hoop(WALL, top), hoop(WALL + 0.004, INSIDE)], dark),
    skin([hoop(WALL + 0.004, INSIDE), hoop(0.357, INSIDE)], dark),
  ];
}

/** Where the outline of a ring is at `along` from its middle, to the side. */
const widthAt = (along) => HALF_WIDTH * (1 - Math.abs(along / HALF_WAGON) ** 2.2) ** (1 / 2.2);

/** A pair of little feet on both sides, that hide the wheels. */
const feet = (at) => at.flatMap((z) => both((s) => pea([(widthAt(z) + 0.004) * s, 0.14, z + 0.01], [0.085, 0.1, 0.11], FOOT, 0)));

/** The spots along the side of a ring, as on many caterpillars. */
const spots = () => both((s) => pea([(widthAt(0) - 0.004) * s, 0.34, 0], [0.03, 0.065, 0.07], role('trim'), 0));

function wagon(colour, rim) {
  const seats = both((s) => block(0.24, 0.05, 0.2, WOOD, [SEAT.aside * s, BENCH - 0.025, -SEAT.back - 0.02]));
  const g = group(mesh([
    ...tub(colour, rim, DEEP, wallOf),
    ...seats,
    ...feet([-0.205, 0.205]),
    ...spots(),
    pea([0, 0.77, -0.37], [0.055, 0.06, 0.055], glowing('#ffe08a'), 0),
  ]));
  g.add(lamp(0, 0.8, 0, 0.6));
  for (const s of [-1, 1]) g.add(seat(SEAT.aside * s, SEAT.height, -SEAT.back, 0, 'sit'));
  return g;
}

/** The neck: a closed ring with the motor in it, its round back under the head. */
function neck() {
  const dome = (inset, y) => hoop(inset, y);
  return group(mesh([
    skin([dome(0.05, BOTTOM), dome(0.008, BOTTOM + 0.05), dome(0, 0.31), dome(0.015, 0.41), dome(0.07, 0.49),
      dome(0.17, 0.55), dome(0.34, 0.575)], GREEN),
    skin([hoop(0.357, BOTTOM), hoop(0.05, BOTTOM)], DEEP),
    ...feet([-0.205, 0.205]),
    ...spots(),
    pea([0, 0.57, 0], [0.1, 0.035, 0.12], LIME),
  ]));
}

const head = role('roof1', 'light');
const MIDDLE = 0.62;

/** A point on the ball of the head: `across` and `up` in radians from the front, `out` times its radius. */
function on(across, up, out = 1) {
  const r = HALF_HEAD * out;
  return [r * Math.sin(across) * Math.cos(up), MIDDLE + r * Math.sin(up), r * Math.cos(across) * Math.cos(up)];
}

/** The leaf in its mouth, with a bite out of one side. */
function mouthful() {
  const spine = (u) => [0.02 + 0.14 * u, 0.45 - 0.13 * u * u, 0.36 + 0.3 * u];
  const half = (u) => 0.085 * Math.sin(Math.PI * Math.min(0.97, 0.06 + u * 0.94)) ** 0.8;
  const bitten = (u) => half(u) * (1 - 0.75 * Math.max(0, 1 - ((u - 0.55) / 0.14) ** 2) ** 0.5);
  const row = (side) => Array.from({ length: 6 }, (_, i) => {
    const u = i / 5;
    const [x, y, z] = spine(u);
    const w = side > 0 ? bitten(u) : side < 0 ? half(u) : 0;
    return [x - 0.55 * w * Math.sign(side), y + 0.01 * (side ? 0 : 1), z + 0.83 * w * Math.sign(side)];
  });
  const rows = [row(-1), row(0), row(1)];
  return [
    skin(rows, GREEN),
    skin([...rows].reverse(), GREEN),
    stick([0, 0.5, 0.95].map(spine), 0.012, DEEP, 2),
  ];
}

function caterpillarHead() {
  const g = group(mesh([
    ball([0, MIDDLE, 0], [HALF_HEAD, HALF_HEAD, HALF_HEAD], head, { seg: [12, 9] }),
    ...both((s) => [
      pea(on(0.52 * s, 0.22, 0.97), [0.1, 0.125, 0.085], '#ffffff'),
      pea(on(0.53 * s, 0.21, 1.14), [0.055, 0.072, 0.045], INK),
      pea(on(0.49 * s, 0.28, 1.25), [0.02, 0.022, 0.016], glowing('#fff6de'), 0),
      pea(on(0.82 * s, -0.14, 0.98), [0.055, 0.04, 0.055], '#ff7a9d', 0),
      stick([on(0.3 * s, 0.95, 0.96), [0.17 * s, 1.1, 0.12], [0.23 * s, 1.21, 0.15]], 0.028, '#173f45', 2),
      pea([0.235 * s, 1.245, 0.155], [0.058, 0.058, 0.058], glowing('#fff6b0')),
    ]),
    pea(on(0, 0.03, 1.07), [0.07, 0.06, 0.066], '#c9485f'),
    stick([on(-0.55, -0.24), on(-0.28, -0.37, 1.005), on(0, -0.41, 1.005), on(0.28, -0.36, 1.005), on(0.55, -0.2)], 0.022, '#6d2a2b', 6),
    ...mouthful(),
    ...both((s) => [
      stick([[0.24 * s, 0.34, 0.06], [0.29 * s, 0.22, 0.09], [0.3 * s, 0.13, 0.1]], 0.055, FOOT, 2),
      pea([0.31 * s, 0.115, 0.115], [0.075, 0.05, 0.085], FOOT, 0),
    ]),
    cyl(0.14, 0.14, 0.08, METAL, [0, 0.22, 0], 8),
  ]));
  g.add(lamp(0, 1.25, 0, 0.7));
  return g;
}

/**
 * The bogie under a ring: two pairs of wheels, one on each rail, their frame and the coupling to the bogie behind.
 * The head stands on one too, and hides it.
 */
const bogie = () => mesh([
  ...[-NECK.half, NECK.half].flatMap((z) => [
    ...both((s) => cyl(WHEEL, WHEEL, 0.035, METAL, [0, 0, 0], 6).rotateZ(Math.PI / 2).translate(RAIL * s, RAIL_TOP + WHEEL, z)),
    block(2 * RAIL, 0.022, 0.022, METAL, [0, RAIL_TOP + WHEEL, z]),
  ]),
  block(0.07, 0.04, 2 * NECK.half, METAL, [0, RAIL_TOP + WHEEL + 0.025, 0]),
  stick([[0, 0.2, -NECK.half], [0, 0.23, -0.32], [0, 0.23, -0.6]], 0.03, METAL, 3),
]);

/** The lap bar, down over the riders, as it lies from its hinge, with a little lamp that lights their faces. */
function bar() {
  const x = HALF_WIDTH - 0.04;
  const [y, z] = [0.465 - HINGE.height, 0.145 - HINGE.along];
  const arm = Math.hypot(y, z);
  return mesh([
    block(2 * x, 0.032, 0.032, role('trim'), [0, y, z]),
    pea([0, y + 0.012, z + 0.02], [0.028, 0.03, 0.028], glowing('#ffe08a'), 0),
    ...both((s) => block(0.028, 0.028, arm, METAL, [0, 0, 0]).rotateX(Math.atan2(y, -z)).translate(x * s, y / 2, z / 2)),
  ]);
}

/** A part that moves: nobody has to walk round it, and the park and the ride along draw its shape where the ride says. */
const part = (name, make, keep = 0) =>
  ({ name, set: 'meadow', live: true, outline: false, ride: { big: 4, keep }, frames: {}, shapes: { e: make } });

export default [
  // A face and feet fall apart when triangles are taken away: these are drawn with few and keep them all
  part('caterpillar-head', caterpillarHead, 640),
  part('caterpillar-neck', neck),
  part('caterpillar-car', () => wagon(GREEN, LIME), 260),
  part('caterpillar-car-pale', () => wagon(LIME, GREEN), 260),
  part('caterpillar-bogie', bogie),
  part('caterpillar-bar', bar),
];
