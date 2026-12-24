/**
 * @file The pieces of Christmas (docs/themes.md): what hangs on a rim, stands on a corner or goes on a head, and the
 * tall fir in the middle of the park. Their numbers and colours are in src/shared/themes/christmas.js. Colours with a
 * role come from the row of the theme that draws the piece. A piece has its place at [0, 0, 0].
 */
import * as THREE from 'three';
import {
  ball, box, cone, cyl, donut, glowing, group, mesh, nub, paintFlat, role,
} from '../../kit/index.js';

/** Turned towards the child, who looks from the south. */
const FACE = Math.PI / 4;
const TAU = Math.PI * 2;

const RED = role('roof1');
const WHITE = role('roof2');
const GOLD = role('trim');
const GREEN = role('leaf');

/** One solid that faces the child. */
const facing = (parts) => mesh(parts.map((g) => g.rotateY(FACE)));
/** A round one: the same from all sides. */
const round = (parts) => mesh(parts);

const cord = () => round([
  nub([0, 0, 0], [0.042, 0.034, 0.042], GREEN),
  nub([0.02, 0.016, 0.02], [0.022, 0.018, 0.022], role('leaf', 'light')),
  nub([-0.022, -0.012, 0.018], [0.022, 0.016, 0.022], role('leaf', 'dark')),
]);

const light = (colour) => () => round([
  nub([0, 0, 0], [0.034, 0.038, 0.034], glowing(colour)),
  nub([0, 0.032, 0], [0.012, 0.01, 0.012], role('car2', 'dark')),
]);

const bow = () => facing([
  ...[-1, 1].flatMap((s) => [
    nub([0.038 * s, 0.004, 0.01], [0.036, 0.024, 0.014], RED),
    nub([0.022 * s, -0.04, 0.01], [0.014, 0.034, 0.01], RED, [0, 0, 0.45 * s]),
  ]),
  nub([0, 0, 0.022], [0.016, 0.018, 0.016], role('roof1', 'dark')),
]);

/** A star with five points, flat and a little thick, about its middle at `y`. */
function star(outer, y, colour) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    const r = i % 2 ? outer * 0.46 : outer;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  const solid = new THREE.ExtrudeGeometry(shape, { depth: outer * 0.34, bevelEnabled: false });
  solid.translate(0, y, -outer * 0.17);
  return paintFlat(solid.index ? solid.toNonIndexed() : solid, colour);
}

const top = () => facing([
  cyl(0.012, 0.012, 0.06, GOLD, [0, 0.03, 0], 6),
  star(0.12, 0.15, glowing('#ffd84d')),
]);

const hub = () => facing([
  donut(0.19, 0.035, GREEN, [0, 0, -0.02], [0, 0, 0], TAU, 24),
  star(0.15, 0, glowing('#ffd84d')),
]);

/** A post in red and white, for the corner of a ride without a roof. */
const post = () => round([
  ...Array.from({ length: 10 }, (_, i) => cyl(0.04, 0.04, 0.14, i % 2 ? WHITE : RED, [0, 0.07 + i * 0.14, 0], 10)),
  cyl(0.075, 0.09, 0.05, role('roof1', 'dark'), [0, 0.025, 0], 12),
  ball([0, 1.45, 0], [0.065, 0.065, 0.065], GOLD),
]);

/** A small fir with three baubles. */
const smallFir = () => round([
  cyl(0.03, 0.035, 0.1, '#8a5a34', [0, 0.05, 0], 8),
  cone(0.17, 0.24, GREEN, [0, 0.2, 0], 12),
  cone(0.135, 0.22, GREEN, [0, 0.33, 0], 12),
  cone(0.095, 0.2, GREEN, [0, 0.46, 0], 12),
  ball([0, 0.57, 0], [0.035, 0.035, 0.035], glowing('#ffd84d')),
  nub([0.09, 0.2, 0.1], [0.028, 0.028, 0.028], glowing('#ff5a4a')),
  nub([-0.06, 0.34, 0.09], [0.026, 0.026, 0.026], glowing('#ffd84d')),
  nub([0.07, 0.42, 0.03], [0.024, 0.024, 0.024], glowing('#6fd0f0')),
]);

/** A present: a box with a ribbon both ways and a bow on top. */
function present([x, z], size, turn, paper, ribbon) {
  const parts = [
    box(size, size * 0.8, size, size * 0.08, paper, [0, size * 0.4, 0]),
    box(size * 1.04, size * 0.82, size * 0.2, 0.004, ribbon, [0, size * 0.4, 0]),
    box(size * 0.2, size * 0.82, size * 1.04, 0.004, ribbon, [0, size * 0.4, 0]),
    ...[-1, 1].map((s) => nub([size * 0.16 * s, size * 0.86, 0], [size * 0.18, size * 0.11, size * 0.09], ribbon)),
  ];
  return parts.map((g) => g.rotateY(turn).translate(x, 0, z));
}

const presents = () => round([
  ...present([-0.05, 0.02], 0.15, 0.35, RED, GOLD),
  ...present([0.08, -0.05], 0.11, -0.25, role('car2'), WHITE),
  ...present([0.04, 0.09], 0.08, 0.7, WHITE, RED),
]);

/** A rim of snow round a flower bed, with three sprigs of holly on the side that the child sees. */
const bedRim = () => round([
  ...Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * TAU;
    return nub([Math.sin(a) * 0.36, 0.02, Math.cos(a) * 0.36], [0.085, 0.045 + (i % 3) * 0.008, 0.085], '#f6faff', [0, a, 0]);
  }),
  ...[-0.5, 0.75, 2.0].flatMap((a) => {
    const [x, z] = [Math.sin(a) * 0.37, Math.cos(a) * 0.37];
    return [
      ...[-1, 1].map((s) => nub([x + Math.cos(a) * 0.045 * s, 0.075, z - Math.sin(a) * 0.045 * s], [0.055, 0.022, 0.032], '#2f7d4f',
        [0, a + 0.4 * s, 0.25 * s])),
      nub([x - 0.014, 0.1, z + 0.012], [0.022, 0.022, 0.022], '#e0353c'),
      nub([x + 0.02, 0.095, z + 0.02], [0.02, 0.02, 0.02], '#e0353c'),
    ];
  }),
]);

/** A wreath for a lamp post. */
const wreath = () => facing([
  donut(0.08, 0.032, GREEN, [0, 0, 0], [0, 0, 0], TAU, 20),
  ...[0.5, 2.2, 3.9].map((a) => nub([Math.sin(a) * 0.08, Math.cos(a) * 0.08, 0.03], [0.016, 0.016, 0.014], glowing('#ff5a4a'))),
  ...[-1, 1].map((s) => nub([0.034 * s, -0.082, 0.032], [0.034, 0.022, 0.012], RED, [0, 0, 0.3 * s])),
  nub([0, -0.08, 0.042], [0.014, 0.016, 0.014], role('roof1', 'dark')),
]);

/**
 * A red hat with a white brim, its tip hanging to the right with a white bobble. `r`: half the width of the red part.
 * It is round at the brim, so that it goes with every way of looking.
 */
function hat(r) {
  const tip = [cone(r * 0.55, r * 1.3, RED, [0, 0, 0], 10).rotateZ(-1).translate(r * 0.5, r * 1.75, 0),
    ball([r * 1.1, r * 1.9, 0], [r * 0.34, r * 0.34, r * 0.34], WHITE)];
  return mesh([
    cone(r, r * 1.9, RED, [0, r * 1.12, 0], 14),
    donut(r, r * 0.34, WHITE, [0, r * 0.22, 0], [Math.PI / 2, 0, 0], TAU, 18),
    ...tip.map((g) => g.rotateY(FACE)),
  ]);
}

/** The tiers of the tall fir: how high each begins, its width and how tall it is. */
const TIERS = [[0.35, 1.02, 0.85], [0.85, 0.86, 0.8], [1.32, 0.68, 0.74], [1.77, 0.5, 0.66], [2.18, 0.32, 0.55]];

/** A light on the side of a tier that the child sees: `a` is round the tree, `up` 0 to 1 on the tier. */
function onTier([base, width, tall], a, up, colour, size) {
  const r = width * (1 - up) + size * 0.3;
  return nub([Math.sin(a) * r, base + tall * up, Math.cos(a) * r], [size, size, size], glowing(colour));
}

function tallFir() {
  const colours = ['#ffd84d', '#ff5a4a', '#6fd0f0', '#ffd84d'];
  const lights = TIERS.flatMap((tier, t) => Array.from({ length: 7 - t }, (_, i) =>
    onTier(tier, -0.9 + (i * 3.4) / (7 - t) + t * 0.23, i % 2 ? 0.3 : 0.1, colours[(i + t) % 4], 0.05)));
  return group(mesh([
    cyl(0.16, 0.2, 0.45, '#8a5a34', [0, 0.22, 0], 12),
    ...TIERS.map(([base, width, tall]) => cone(width, tall, GREEN, [0, base + tall / 2, 0], 22)),
    /* A little snow along the edge of each tier, on the side that the child sees. */
    ...TIERS.flatMap(([base, width], t) => Array.from({ length: 6 }, (_, i) => {
      const a = -0.75 + i * 0.62 + t * 0.31;
      return nub([Math.sin(a) * width * 0.9, base + 0.07, Math.cos(a) * width * 0.9], [0.1 - t * 0.012, 0.045, 0.1 - t * 0.012], '#ffffff');
    })),
    cyl(0.02, 0.02, 0.1, GOLD, [0, 2.76, 0], 6),
    ...lights,
    ...present([-0.55, 1.0], 0.42, 0.5, RED, GOLD),
    ...present([0.62, 0.92], 0.34, -0.3, role('car1'), WHITE),
    ...present([1.04, 0.3], 0.3, 0.2, role('car2'), RED),
    ...present([-1.02, 0.34], 0.28, -0.6, WHITE, RED),
    ...present([1.0, -0.62], 0.36, 0.9, RED, WHITE),
  ]), mesh([star(0.24, 3.02, glowing('#ffd84d')).rotateY(FACE)]));
}

const piece = (name, make) => ({ name: `christmas-${name}`, set: 'theme-christmas', outline: false, frames: { e: make } });

export default [
  piece('cord', cord),
  piece('light0', light('#ffd84d')),
  piece('light1', light('#ff5a4a')),
  piece('light2', light('#6fd0f0')),
  piece('hang', bow),
  piece('top', top),
  piece('hub', hub),
  piece('post', post),
  piece('foot0', smallFir),
  piece('foot1', presents),
  piece('lamp', wreath),
  piece('rim', bedRim),
  piece('hat', () => hat(0.054)),
  piece('pip', () => hat(0.084)),
  piece('giant', () => hat(0.3)),
  piece('wonder', tallFir),
];
