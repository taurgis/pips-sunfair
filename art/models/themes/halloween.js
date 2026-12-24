/**
 * @file The pieces of Halloween for a child of seven (docs/themes.md): laughing pumpkins, friendly ghosts, pointed
 * hats, autumn leaves and the great pumpkin in the middle of the park. Nothing with teeth, blood or bones. Their
 * numbers and colours are in src/shared/themes/halloween.js. A piece has its place at [0, 0, 0].
 */
import * as THREE from 'three';
import { ball, box, cone, cyl, donut, glowing, group, mesh, nub, paintFlat, rod, role } from '../../kit/index.js';

/** Turned towards the child, who looks from the south. */
const FACE = Math.PI / 4;
const TAU = Math.PI * 2;

const PURPLE = role('trim');
const PURPLE_DARK = role('trim', 'dark');
const ORANGE = role('roof1');
const SKINS = ['#ff8f2e', '#f07f2c', '#ff8f3e', '#ee7d2b'];
const GRIN = glowing('#ffd84d');
const WHITE = '#fff8ea';
const INK = '#173f45';

/** Turns some solids to face the child. */
const facing = (parts) => parts.map((g) => g.rotateY(FACE));
const at = (parts, x, y, z) => parts.map((g) => g.translate(x, y, z));

/** A flat shape from points in a plane that looks to +z, a little thick. */
function flat(points, deep, colour) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x, y));
  const solid = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false });
  return paintFlat(solid.index ? solid.toNonIndexed() : solid, colour);
}

/** A wide laughing mouth without a tooth: a sickle of a curve with its ends up. `r`: the size of the pumpkin. */
function grin(r, colour) {
  const lower = Array.from({ length: 13 }, (_, i) => {
    const u = i / 6 - 1;
    return [u * r * 0.56, -r * 0.14 - r * 0.34 * (1 - u * u)];
  });
  const upper = Array.from({ length: 11 }, (_, i) => {
    const u = (9 - i * 1.8) / 9;
    return [u * r * 0.5, -r * 0.15 - r * 0.12 * (1 - u * u)];
  });
  return flat([...lower, ...upper], r * 0.06, colour);
}

/** A happy eye: round, with a bright dot, about [x, y] at the front `z`. */
const eye = (r, x, y, z, colour) => [
  nub([x, y, z], [r * 0.15, r * 0.19, r * 0.06], colour),
  nub([x + r * 0.04, y + r * 0.06, z + r * 0.06], [r * 0.05, r * 0.05, r * 0.03], WHITE),
];

/** The face that is cut into a pumpkin of half width `r`, at its front `z`. It gives light in the evening. */
const face = (r, z) => [
  ...[-1, 1].flatMap((s) => eye(r, s * r * 0.34, r * 0.18, z, GRIN)),
  grin(r, GRIN).translate(0, 0, z - r * 0.02),
  ...[-1, 1].map((s) => nub([s * r * 0.58, -r * 0.08, z - r * 0.1], [r * 0.1, r * 0.07, r * 0.04], '#ff9dbb')),
];

/** A pumpkin with its bottom at [0, 0, 0]: lobes, a stem and, unless `plain`, a laughing face towards the child. */
function pumpkin(r, { plain = false, stem = true } = {}) {
  const y = r * 0.72;
  return [
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * TAU + FACE;
      return ball([Math.sin(a) * r * 0.4, y, Math.cos(a) * r * 0.4], [r * 0.6, r * 0.72, r * 0.6], SKINS[i % SKINS.length]);
    }),
    ...(stem ? [rod([[0, y + r * 0.6, 0], [0, y + r * 0.86, 0], [r * 0.16, y + r * 1.02, 0]], r * 0.11, '#4d9a3f', 6)] : []),
    ...(plain ? [] : facing(face(r, r * 1.0)).map((g) => g.translate(0, y, 0))),
  ];
}

/** A pointed hat with a wide brim, a band and a tip that nods. `r`: half the width of its cone. */
function hatParts(r, { brim = 1.55, buckle = false } = {}) {
  return [
    cyl(r * brim, r * brim * 1.04, r * 0.16, PURPLE, [0, r * 0.08, 0], 20),
    cyl(r * 0.96, r * 1.04, r * 0.36, ORANGE, [0, r * 0.32, 0], 16),
    cone(r, r * 1.75, PURPLE, [0, r * 1.25, 0], 16),
    cone(r * 0.36, r * 0.9, PURPLE_DARK, [0, 0, 0], 8).rotateZ(-1.0).translate(r * 0.3, r * 2.14, 0),
    ...(buckle ? facing([box(r * 0.34, r * 0.3, r * 0.1, r * 0.03, '#ffd23e', [0, r * 0.34, r * 1.0])]) : []),
  ];
}

const hat = (r, how) => () => mesh(hatParts(r, how));

const cord = () => mesh([nub([0, 0, 0], [0.024, 0.022, 0.024], role('post', 'dark'))]);

const light = (colour) => () => mesh([
  nub([0, 0, 0], [0.033, 0.038, 0.033], glowing(colour)),
  nub([0, 0.03, 0], [0.012, 0.01, 0.012], role('post', 'dark')),
]);

/** A little pumpkin under a string. */
const hang = () => mesh([cyl(0.005, 0.005, 0.04, role('post', 'dark'), [0, -0.02, 0], 5), ...at(pumpkin(0.072, { stem: false }), 0, -0.14, 0)]);

/** A pumpkin with a hat on top of a roof. */
const top = () => mesh([...pumpkin(0.14, { stem: false }), ...at(hatParts(0.075), 0, 0.19, 0)]);

/** A great laughing face for the heart of a wheel or the middle of the gate. */
const hub = () => mesh(facing([
  ...Array.from({ length: 7 }, (_, i) => {
    const x = (i - 3) * 0.052;
    return ball([x, 0, -Math.abs(i - 3) * 0.008], [0.062, 0.18 - Math.abs(i - 3) * 0.022, 0.06], SKINS[i % SKINS.length]);
  }),
  rod([[0, 0.16, 0], [0.02, 0.23, 0]], 0.022, '#4d9a3f', 5),
  ...face(0.19, 0.062),
]));

/** A crooked branch with a purple knob, for the corner of a ride without a roof. */
const post = () => mesh([
  rod([[0, 0, 0], [0.04, 0.4, 0], [-0.035, 0.85, 0], [0.02, 1.15, 0], [0, 1.44, 0]], 0.042, '#6f4122', 18),
  rod([[0.04, 0.4, 0], [0.13, 0.52, 0]], 0.018, '#6f4122', 6),
  rod([[-0.035, 0.85, 0], [-0.13, 0.99, 0]], 0.018, '#6f4122', 6),
  nub([-0.14, 1.0, 0], [0.035, 0.022, 0.03], '#ff9c3a'),
  nub([0, 1.5, 0], [0.075, 0.075, 0.075], PURPLE),
]);

/** Three pumpkins on a bit of straw. */
const pile = () => mesh([
  ...at(pumpkin(0.13), -0.01, 0, 0.0),
  ...at(pumpkin(0.075), 0.12, 0, -0.08),
  ...at(pumpkin(0.062, { plain: true }), -0.1, 0, 0.11),
]);

/** A friendly ghost about its middle: round, with rosy cheeks, a smile and two little waving arms. `s`: how large. */
function ghost(s) {
  const body = [
    cyl(0.12 * s, 0.16 * s, 0.22 * s, WHITE, [0, 0.14 * s, 0], 18),
    ball([0, 0.26 * s, 0], [0.122 * s, 0.13 * s, 0.122 * s], WHITE),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * TAU;
      return nub([Math.sin(a) * 0.125 * s, 0.045 * s, Math.cos(a) * 0.125 * s], [0.052 * s, 0.045 * s, 0.052 * s], WHITE);
    }),
  ];
  const front = [
    ...[-1, 1].flatMap((side) => eye(0.3 * s, side * 0.045 * s, 0.29 * s, 0.12 * s, INK)),
    nub([0, 0.232 * s, 0.128 * s], [0.028 * s, 0.018 * s, 0.014 * s], '#c9485f'),
    ...[-1, 1].map((side) => nub([side * 0.078 * s, 0.245 * s, 0.105 * s], [0.026 * s, 0.018 * s, 0.012 * s], '#ff9dbb')),
    nub([-0.165 * s, 0.22 * s, 0.02 * s], [0.06 * s, 0.035 * s, 0.035 * s], WHITE, [0, 0, -0.7]),
    nub([0.165 * s, 0.16 * s, 0.02 * s], [0.06 * s, 0.035 * s, 0.035 * s], WHITE, [0, 0, -0.5]),
  ];
  return [...body, ...facing(front)];
}

/** A pumpkin lantern on a lamp post. */
const lampPiece = () => mesh([
  cyl(0.006, 0.006, 0.04, role('post', 'dark'), [0, -0.01, 0], 5),
  ...at(pumpkin(0.09, { stem: false }), 0, -0.165, 0),
]);

const LEAVES = ['#ff8f2e', '#ffb52e', '#c9485f', '#e87929', '#ffd23e'];

/** A ring of fallen leaves with two tiny pumpkins, round a flower bed. */
const bedRim = () => mesh([
  ...Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * TAU;
    const r = 0.37 + (i % 3) * 0.022;
    return nub([Math.sin(a) * r, 0.02 + (i % 2) * 0.012, Math.cos(a) * r], [0.07, 0.018, 0.042], LEAVES[i % LEAVES.length], [0, a + (i % 4), 0]);
  }),
  ...[-0.35, 1.7].flatMap((a) => at(pumpkin(0.066), Math.sin(a) * 0.38, 0.02, Math.cos(a) * 0.38)),
]);

/* ------------------------------------------------------------------ the great pumpkin */

/** A bale of straw at [x, z], turned. */
const bale = (x, z, turn, y = 0) => [
  box(0.44, 0.24, 0.28, 0.06, '#f0cf8a', [0, 0.12, 0]),
  ...[-0.12, 0.12].map((dx) => box(0.035, 0.248, 0.288, 0.006, '#c9a26a', [dx, 0.12, 0])),
].map((g) => g.rotateY(turn).translate(x, y, z));

function greatPumpkin() {
  const big = 0.98;
  const body = [
    ...Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * TAU + FACE;
      return ball([Math.sin(a) * big * 0.46, 0.86, Math.cos(a) * big * 0.46], [big * 0.54, big * 0.82, big * 0.54], SKINS[i % SKINS.length],
        { seg: [18, 13] });
    }),
    /* Its face, large, towards the child. */
    ...facing([
      ...[-1, 1].flatMap((s) => eye(big * 1.15, s * 0.36, 1.12, big * 0.985, GRIN)),
      grin(big * 1.18, GRIN).translate(0, 1.04, big * 0.975),
      ...[-1, 1].map((s) => nub([s * 0.6, 0.86, big * 0.8], [0.12, 0.085, 0.05], '#ff9dbb', [0, s * 0.6, 0])),
    ]),
  ];
  const hatOn = hatParts(0.5, { brim: 1.75, buckle: true }).map((g) => g.translate(0, 1.56, 0));
  return group(mesh([
    cyl(1.36, 1.4, 0.06, '#8f9a3e', [0, 0.03, 0], 36),
    ...body,
    ...hatOn,
    ...at(pumpkin(0.3), -0.05, 0.05, 1.14),
    ...at(pumpkin(0.24), 1.12, 0.05, -0.05),
    ...at(pumpkin(0.19, { plain: true }), 0.98, 0.05, 0.62),
    ...at(pumpkin(0.17), 0.62, 0.05, 1.12),
    ...at(pumpkin(0.22), -1.08, 0.05, 0.46),
    ...bale(-0.82, 0.9, 0.5),
    ...bale(1.02, -0.7, -0.9),
    ...at(pumpkin(0.14), -0.82, 0.3, 0.92),
    ...at(ghost(1.45), -0.62, 0.05, 1.2),
    ...at(ghost(1.2), 1.2, 0.2, -0.66),
    ...Array.from({ length: 22 }, (_, i) => {
      const a = i * 2.4;
      const r = 1.0 + (i % 5) * 0.085;
      return nub([Math.sin(a) * r, 0.075, Math.cos(a) * r], [0.085, 0.016, 0.05], LEAVES[i % LEAVES.length], [0, a * 1.7, 0]);
    }),
  ]), mesh([donut(0.07, 0.018, '#ffd23e', [0.8, 3.0, 0], [0, FACE, 0], TAU, 14)]));
}

const piece = (name, make) => ({ name: `halloween-${name}`, set: 'theme-halloween', outline: false, frames: { e: make } });

export default [
  piece('cord', cord),
  piece('light0', light('#ff9c3a')),
  piece('light1', light('#c79bf0')),
  piece('light2', light('#c4e86f')),
  piece('hang', hang),
  piece('top', top),
  piece('hub', hub),
  piece('post', post),
  piece('foot0', pile),
  piece('foot1', () => mesh(ghost(1.05))),
  piece('lamp', lampPiece),
  piece('rim', bedRim),
  piece('hat', hat(0.04)),
  piece('pip', hat(0.064)),
  piece('giant', hat(0.24, { brim: 1.6, buckle: true })),
  piece('wonder', greatPumpkin),
];
