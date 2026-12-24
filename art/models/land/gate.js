/**
 * @file The gate of the park: two towers with pointed roofs, an arch with the sun on it, a ticket booth, and barriers that
 * stand open between the three tiles of the avenue. They stand between the places where animals walk.
 */
import {
  INK, both, box, cone, cyl, donut, footPoint, frontPoint, glowing, group, lamp, mesh, nub, postPoint, rim, role, rod,
  topPoint, tube,
} from '../../kit/index.js';

const WIDE = 2.0;
const paint = (colour) => (t, th, out) => out.set(colour);

/** A tower: a round post with a ring, a pointed roof, a knob and a pennant. */
const tower = (s) => [
  cyl(0.22, 0.28, 2.0, role('post'), [WIDE * s, 1.0, 0], 16),
  cyl(0.3, 0.32, 0.14, role('base'), [WIDE * s, 0.07, 0], 16),
  donut(0.25, 0.04, role('trim'), [WIDE * s, 1.62, 0], [Math.PI / 2, 0, 0]),
  cone(0.44, 0.74, role('roof1'), [WIDE * s, 2.37, 0], 16),
  donut(0.4, 0.035, role('roof2'), [WIDE * s, 2.04, 0], [Math.PI / 2, 0, 0]),
  nub([WIDE * s, 2.8, 0], [0.1, 0.1, 0.1], role('trim')),
  rod([[WIDE * s, 2.8, 0], [WIDE * s, 3.12, 0]], 0.016, role('post', 'dark'), 4),
  box(0.3, 0.14, 0.02, 0.008, role('cloth'), [WIDE * s + 0.16, 3.03, 0]),
];

/** The sun over the middle of the arch: a face with rays, seen from both sides. */
const sun = () => [
  cyl(0.34, 0.34, 0.1, '#ffd23e', [0, 0, 0], 24).rotateX(Math.PI / 2).translate(0, 2.72, 0),
  ...Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return nub([Math.cos(a) * 0.47, 2.72 + Math.sin(a) * 0.47, 0], [0.085, 0.085, 0.05], '#ffb02e');
  }),
  ...[1, -1].flatMap((f) => [
    ...both((s) => nub([0.11 * s, 2.79, 0.07 * f], [0.028, 0.038, 0.012], INK)),
    tube({ path: [[-0.11, 2.65, 0.07 * f], [0, 2.59, 0.075 * f], [0.11, 2.65, 0.07 * f]], steps: 8, ring: 6, radius: () => 0.017, color: paint(INK) }),
  ]),
];

const arch = () => [
  tube({ path: [[-WIDE, 1.78, 0], [0, 2.42, 0], [WIDE, 1.78, 0]], steps: 18, ring: 10, radius: () => 0.2, color: role('roof1', 'light') }),
  tube({ path: [[-WIDE, 1.55, 0], [0, 2.14, 0], [WIDE, 1.55, 0]], steps: 18, ring: 8, radius: () => 0.07, color: role('roof2') }),
  ...[-1.5, -0.9, 0.9, 1.5].map((x, i) =>
    nub([x, 2.34 - x * x * 0.135, 0.2], [0.11, 0.11, 0.06], glowing(['#ffd23e', '#5fc4ee', '#8bd3a0', '#ffffff'][i]))),
  // flags on a string under the arch, high above every head
  ...Array.from({ length: 9 }, (_, i) => {
    const x = -1.6 + i * 0.4;
    const y = 1.96 - x * x * 0.13;
    return cone(0.085, 0.18, [role('cloth'), '#5fc4ee', '#ffd23e'][i % 3], [0, 0, 0], 4).rotateX(Math.PI).translate(x, y - 0.3, 0);
  }),
];

/** A barrier between two tiles of the avenue: a low cabinet with a red cap and a round light, its arm folded away. */
const turnstile = (x) => [
  box(0.13, 0.3, 0.46, 0.04, '#9fb0ba', [x, 0.15, -0.1]),
  box(0.17, 0.07, 0.5, 0.03, role('roof1'), [x, 0.33, -0.1]),
  box(0.14, 0.05, 0.47, 0.01, '#5b7a8c', [x, 0.1, -0.1]),
  nub([x, 0.38, 0.06], [0.045, 0.03, 0.045], role('trim')),
];

/** The booth where nobody has to pay: a counter, a striped roof, a round window. */
const booth = () => {
  const x = -2.78;
  return [
    box(0.72, 0.72, 0.6, 0.06, role('post'), [x, 0.36, 0]),
    box(0.78, 0.08, 0.66, 0.03, role('base'), [x, 0.52, 0]),
    box(0.44, 0.3, 0.04, 0.02, '#c6eefb', [x, 0.72, 0.31]),
    cyl(0.04, 0.04, 0.3, role('post', 'dark'), [x - 0.33, 0.85, 0.27], 8),
    cyl(0.04, 0.04, 0.3, role('post', 'dark'), [x + 0.33, 0.85, 0.27], 8),
    cone(0.62, 0.42, role('roof1'), [x, 1.18, 0], 16),
    cone(0.36, 0.25, role('roof2'), [x, 1.31, 0], 16),
    nub([x, 1.5, 0], [0.07, 0.07, 0.07], role('trim')),
  ];
};

const make = () => {
  const thing = group(mesh([
    ...both(tower), ...arch(), ...sun(), ...booth(),
    ...[-1.5, -0.5, 0.5, 1.5].flatMap(turnstile),
  ]));
  for (const s of [-1, 1]) thing.add(lamp(WIDE * s, 1.8, 0.3, 2.2), postPoint(WIDE * s, 1.2, 0.3), topPoint(WIDE * s, 3.12, 0, 0.2));
  thing.add(lamp(0, 2.2, 0.3, 2.6), frontPoint(0, 2.72, 0.12), topPoint(0, 3.25, 0, 0.3), topPoint(-2.78, 1.57, 0, 0.3));
  thing.add(rim([[-WIDE, 1.98, 0.22], [-1, 2.38, 0.22], [0, 2.52, 0.22], [1, 2.38, 0.22], [WIDE, 1.98, 0.22]]));
  thing.add(rim([[-3.16, 0.98, 0.32], [-2.78, 1.0, 0.56], [-2.4, 0.98, 0.32]]));
  thing.add(footPoint(-WIDE, 0.2), footPoint(WIDE, 0.2), footPoint(-2.78, 0.2));
  return thing;
};

export default {
  name: 'gate',
  set: 'common',
  casts: true,
  ride: { big: 6, keep: 900 },
  frames: { e: make },
};
