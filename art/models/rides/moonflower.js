/**
 * @file The Moonflower (docs/rides/moonflower.md): the green cup with its leaves and the fence round the lot as a
 * picture, and what moves drawn live: the bridge that folds up into a door, the turntable with the heart of the
 * flower, and a leaf for three. The petals are in moonflower-petal.js, the hawkmoth in moth.js.
 */
import { at, ball, box, cyl, donut, footPoint, glowing, group, lamp, mesh, nub, ringRim, rod, role, seat, topPoint, tube } from '../../kit/index.js';
import { booth, fence, gate } from './form.js';
import SPEC from '../../../src/shared/catalog/rides/moonflower.js';
import { lotOf } from '../../../src/render/rides/form.js';
import { BRIDGE, CUP, DISC, LEAF, fenceOf } from '../../../src/render/rides/moonflower-stage.js';

const TAU = Math.PI * 2;
const ring = (n, make) => Array.from({ length: n }, (_, i) => make((i / n) * TAU, i)).flat();
const GOLD = '#ffe08a';

/** A leaf of the flower plant: flat and pointed, with a midrib, lying out from the cup at the angle `a`. */
function blade(a, from, length, width, height, lift, shade) {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const out = (r, y) => [s * r, y, c * r];
  return [
    ball(out(from + length / 2, height + lift / 2), [width / 2, 0.035, length / 2], role('leaf', shade),
      { seg: [12, 7], rot: [-Math.atan2(lift, length), a, 0] }),
    rod([out(from, height + 0.02), out(from + length * 0.5, height + lift * 0.6 + 0.04), out(from + length * 0.92, height + lift + 0.02)],
      0.022, role('leaf', 'light'), 6),
  ];
}

function cup() {
  const R = CUP.radius;
  return mesh([
    // The stalk end below, the bowl of the flower above it, and its lip.
    cyl(1.75, 1.45, 0.3, role('leaf', 'dark'), [0, 0.15, 0], 40),
    cyl(R - 0.03, 1.75, 0.62, role('leaf'), [0, 0.6, 0], 40),
    donut(R - 0.05, 0.06, role('leaf', 'light'), [0, CUP.height - 0.06, 0], [Math.PI / 2, 0, 0], TAU, 48),
    // Ten sepals up the sides, one under each petal.
    ...ring(10, (a, i) => {
      const turn = a + Math.PI / 10 + 0.02;
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      const shade = role('leaf', i % 2 ? 'light' : 'dark');
      return [ball([s * (R - 0.2), 0.55, c * (R - 0.2)], [0.3, 0.44, 0.09], shade, { seg: [10, 8], rot: [0.32, turn, 0] })];
    }),
    ...ring(20, (a) => {
      const turn = a + Math.PI / 20;
      // None beside the bridge, at the front.
      if (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.2) return [];
      return [nub([Math.sin(turn) * (R + 0.01), 0.86, Math.cos(turn) * (R + 0.01)], [0.045, 0.045, 0.045], glowing(GOLD))];
    }),
  ]);
}

/**
 * Big leaves at the sides and behind, where nobody walks. In the picture of the cup itself: a floor of their own would
 * take a picture as large again.
 */
const ground = () => mesh([1.8, 2.45, 3.15, 3.85, 4.5].flatMap((a, i) => blade(a, 1.7, 1.55, 0.66, 0.04, 0.12, i % 2 ? 'base' : 'dark')));

/** Two tendrils beside the bridge with a lantern bud on each. */
const tendrils = () => mesh([-1, 1].flatMap((q) => [
  rod([[0.6 * q, 0, 2.17], [0.66 * q, 0.55, 2.18], [0.58 * q, 0.92, 2.08], [0.5 * q, 1.0, 1.98]], 0.028, role('leaf', 'dark'), 12),
  nub([0.67 * q, 0.62, 2.18], [0.065, 0.085, 0.065], glowing(GOLD)),
]));

/**
 * In the evening the light of the two lantern buds reaches over the yard, to the first who wait, and the gates have
 * a little of it too.
 */
const lights = () => [
  ...[-1, 1].map((q) => lamp(0.67 * q, 0.62, 2.18, 1.7)),
  lamp(lot.door[0], 0.62, lot.front, 1.3),
  lamp(lot.exit[0], 0.62, lot.front, 0.9),
];

/** The points for a theme: round the lip, on top of the lantern buds, and at the foot. */
const points = () => [
  ringRim(CUP.radius + 0.02, CUP.height - 0.1, 20),
  topPoint(0.67, 0.72, 2.18, 0.12),
  topPoint(-0.67, 0.72, 2.18, 0.12),
  footPoint(1.2, 1.2),
  footPoint(-1.2, -1.2),
];

const lot = lotOf(SPEC);
const still = () => group(ground(), cup(), tendrils(), gate(lot.door, lot.front, 'in'), gate(lot.exit, lot.front, 'out'), ...lights(), ...points());

/** One picture for a short length of each side of the fence, round its own middle. */
const fences = () => Object.fromEntries(fenceOf(lot).map(({ name, long: [x, y] }) => [name, () => fence([-x / 2, -y / 2], [x / 2, y / 2])]));

/**
 * The bridge, from its hinge: it lies along +y as a petal piece does, its walking side toward +z. It is a leaf of the
 * plant: folded up, its back with the veins leans against the bud.
 */
function bridge() {
  const length = Math.hypot(BRIDGE.foot - BRIDGE.top, BRIDGE.height);
  const w = BRIDGE.width / 2;
  const vein = role('leaf', 'light');
  return mesh([
    ball([0, length / 2, -0.02], [w * 1.25, length / 2 + 0.02, 0.035], role('leaf'), { seg: [12, 9] }),
    ball([0, length + 0.04, -0.02], [w * 0.4, 0.16, 0.025], role('leaf'), { seg: [8, 6] }),
    box(0.035, length - 0.06, 0.02, 0.006, vein, [0, length / 2 + 0.04, -0.056]),
    ...[-1, 1].flatMap((q) => [0.22, 0.46, 0.7].map((f) => rod(
      [[0, length * f, -0.058], [q * w * 0.5, length * (f + 0.08), -0.055], [q * w * 0.95, length * (f + 0.17), -0.045]],
      0.014, vein, 6))),
    // Treads across the other side, so that it reads as a way in.
    ...[0.2, 0.42, 0.64, 0.86].map((f) => box(w * 1.7, 0.05, 0.022, 0.008, role('base'), [0, length * f, 0.022])),
  ]);
}

/** The turntable with the heart of the flower: its floor at y = 0, its stalk below, hidden in the cup when it is down. */
function disc() {
  const R = DISC.radius;
  // Six of everything round the middle: after whole and half turns the heart looks as before.
  const ray = (a) => ball([Math.sin(a) * 0.62, 0.002, Math.cos(a) * 0.62], [0.17, 0.012, 0.62], glowing('#fff0cf'), { seg: [10, 4], rot: [0, a, 0] });
  const star = ring(6, (a) => [ray(a)]);
  return mesh([
    cyl(R, R - 0.04, 0.14, '#c79bf0', [0, -0.08, 0], 48),
    cyl(R - 0.1, R - 0.1, 0.02, '#fff6da', [0, -0.008, 0], 48),
    ...star,
    cyl(0.5, 0.5, 0.012, glowing('#ffe9bd'), [0, 0.008, 0], 30),
    donut(R - 0.06, 0.035, '#ffd9e4', [0, -0.01, 0], [Math.PI / 2, 0, 0], TAU, 48),
    ...ring(12, (a) => [nub([Math.sin(a) * (R - 0.02), -0.07, Math.cos(a) * (R - 0.02)], [0.04, 0.04, 0.04], glowing(GOLD))]),
    // The stalk that lifts it.
    cyl(1.0, 0.45, 0.3, '#8bc46a', [0, -0.3, 0], 20),
    cyl(0.45, 0.35, 0.75, '#5fa84c', [0, -0.8, 0], 14),
    // The pot of nectar and the stamens with their golden tops.
    cyl(0.17, 0.24, 0.3, '#d9c79a', [0, 0.15, 0], 14),
    nub([0, 0.36, 0], [0.19, 0.14, 0.19], glowing('#ffc928')),
    donut(0.14, 0.035, '#fff6da', [0, 0.45, 0], [Math.PI / 2, 0, 0], TAU, 14),
    ...ring(6, (a) => {
      const [s, c] = [Math.sin(a), Math.cos(a)];
      return [
        rod([[s * 0.15, 0.3, c * 0.15], [s * 0.27, 0.62, c * 0.27], [s * 0.33, 0.9, c * 0.33]], 0.022, glowing('#fff0cf'), 6),
        nub([s * 0.34, 0.95, c * 0.34], [0.05, 0.065, 0.05], glowing(GOLD)),
      ];
    }),
  ]);
}

/** A leaf for three who look to +z: what they sit on and its back. */
function leaf() {
  const w = LEAF.width / 2;
  return group(
    mesh([
      ball([0, LEAF.seat - 0.07, 0], [w, 0.065, 0.26], role('leaf'), { seg: [16, 8] }),
      ball([0, LEAF.seat + 0.02, -0.27], [w * 0.92, 0.2, 0.045], role('leaf', 'light'), { seg: [16, 8], rot: [-0.18, 0, 0] }),
      box(0.04, 0.26, 0.015, 0.006, role('leaf', 'dark'), [0, LEAF.seat + 0.03, -0.225]),
      cyl(0.08, 0.12, 0.14, role('leaf', 'dark'), [0, 0.05, 0], 8),
    ]),
    ...[-1, 0, 1].map((k) => seat(k * LEAF.beside, LEAF.seat, 0, 0)),
  );
}

/** The bar in front of a leaf, from its hinge under the front edge: it swings down and away while they get on. */
function bar() {
  const w = LEAF.width / 2;
  return mesh([
    tube({ path: [[-w + 0.05, 0.06, -0.02], [-w * 0.6, 0.21, 0.05], [w * 0.6, 0.21, 0.05], [w - 0.05, 0.06, -0.02]], steps: 8, ring: 4,
      radius: () => 0.024, color: (t, th, out) => out.set('#ffd23e') }),
  ]);
}

/** A firefly: a speck of light, a pixel or two across, so eight triangles are round enough. */
const fly = () => mesh([ball([0, 0, 0], [0.042, 0.042, 0.042], glowing('#eaff9a'), { seg: [4, 2] })]);

/** A live part: a shape and no pictures. */
const live = (name, make, ride) => ({ name, set: 'garden', outline: false, live: true, frames: {}, shapes: { e: () => at(group(make()), 0, 0, 0) }, ride });

const leaves = {
  ...live('moonflower-leaf', leaf, { big: 1, keep: 80 }),
  shapes: { e: () => at(group(leaf()), 0, 0, 0), bar: () => at(group(bar()), 0, 0, 0) },
};

export default [
  { name: 'moonflower', set: 'garden', casts: true, ride: { big: 4 }, frames: { e: still } },
  { name: 'moonflower-fence', set: 'garden', casts: true, frames: fences(), turned: Object.keys(fences()) },
  // The booth stands far to one side: a picture of its own, or the flower's picture would be mostly air.
  { name: 'moonflower-booth', set: 'garden', casts: true, frames: { e: () => at(group(booth(SPEC)), -lot.booth[0], 0, -lot.booth[1], 0) } },
  live('moonflower-bridge', bridge, { big: 2, keep: 120 }),
  live('moonflower-disc', disc, { big: 3, keep: 400 }),
  leaves,
  live('moonflower-fly', fly, { keep: 8 }),
];
