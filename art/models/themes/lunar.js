/**
 * @file The pieces of Chinese New Year (docs/themes.md): red lanterns (happiness), mandarin trees (wealth and luck),
 * plum and peach blossom (spring, a new beginning), red and gold, and the great blossom tree in the middle of the park.
 * No writing, no white, no costume and no animal of the year. Their numbers and colours are in
 * src/shared/themes/lunar.js. A piece has its place at [0, 0, 0].
 */
import { ball, box, cyl, donut, glowing, group, mesh, nub, rod, role } from '../../kit/index.js';

/** Turned towards the child, who looks from the south. */
const FACE = Math.PI / 4;
const TAU = Math.PI * 2;

const RED = role('roof1');
const GOLD = role('trim');
const DEEP = role('roof1', 'dark');
const LAMP_RED = glowing('#ff5a4a');
const LAMP_GOLD = glowing('#ffd84d');
const LAMP_ORANGE = glowing('#ff9c3a');

/** Turns some solids to face the child. */
const facing = (parts) => parts.map((g) => g.rotateY(FACE));

/**
 * A round red lantern about its middle at `y`, `r` half its width: a glowing body, gold ribs, gold caps and a tassel.
 * `string`: the thread it hangs on, up to this height above its cap.
 */
function lantern(r, y, { string = 0, tassel = true, ribs = 4 } = {}) {
  const tall = r * 0.84;
  return [
    ball([0, y, 0], [r, tall, r], LAMP_RED),
    ...Array.from({ length: ribs }, (_, i) => donut(r * 0.99, r * 0.055, GOLD, [0, 0, 0], [0, (i * Math.PI) / ribs + 0.3, 0], TAU, 18)
      .scale(1, tall / r, 1).translate(0, y, 0)),
    cyl(r * 0.46, r * 0.52, r * 0.22, GOLD, [0, y + tall * 0.98, 0], 12),
    cyl(r * 0.52, r * 0.46, r * 0.22, GOLD, [0, y - tall * 0.98, 0], 12),
    ...(string ? [cyl(r * 0.07, r * 0.07, string, GOLD, [0, y + tall + string / 2, 0], 6)] : []),
    ...(tassel ? [
      cyl(r * 0.08, r * 0.08, r * 0.3, GOLD, [0, y - tall - r * 0.2, 0], 6),
      cyl(r * 0.1, r * 0.3, r * 0.85, RED, [0, y - tall - r * 0.75, 0], 7),
    ] : []),
  ];
}

/** A blossom of five round petals that looks to +z, `r` across its half, with a gold heart. */
const blossom = (r, petal = '#ff8fae', heart = LAMP_GOLD) => [
  ...Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * TAU;
    return ball([Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0], [r * 0.44, r * 0.44, r * 0.14], petal);
  }),
  nub([0, 0, r * 0.16], [r * 0.26, r * 0.26, r * 0.1], heart),
];

const cord = () => mesh([nub([0, 0, 0], [0.028, 0.024, 0.028], GOLD)]);

const light = (colour) => () => mesh([
  nub([0, 0, 0], [0.03, 0.036, 0.03], colour),
  nub([0, 0.03, 0], [0.012, 0.01, 0.012], GOLD),
]);

/** The small lantern under a string. */
const hang = () => mesh(lantern(0.074, -0.1, { string: 0.04, ribs: 3 }));

/** The lantern on top of a roof. */
const top = () => mesh([
  cyl(0.012, 0.012, 0.08, GOLD, [0, 0.03, 0], 6),
  ...lantern(0.13, 0.18, { tassel: false }),
  nub([0, 0.31, 0], [0.028, 0.034, 0.028], GOLD),
]);

/** A great blossom for the heart of a wheel or the middle of the gate. */
const hub = () => mesh(facing([
  donut(0.2, 0.022, GOLD, [0, 0, -0.03], [0, 0, 0], TAU, 28),
  ...blossom(0.19, '#ff7a9d'),
]));

/** A red post with gold rings, for the corner of a ride without a roof, with a lantern at its head. */
const post = () => mesh([
  cyl(0.042, 0.046, 1.4, RED, [0, 0.7, 0], 10),
  cyl(0.075, 0.09, 0.06, DEEP, [0, 0.03, 0], 12),
  ...[0.14, 0.9].map((y) => cyl(0.056, 0.056, 0.035, GOLD, [0, y, 0], 12)),
  ...lantern(0.11, 1.5, { tassel: false }),
  nub([0, 1.62, 0], [0.03, 0.038, 0.03], GOLD),
]);

/** A mandarin tree in a red pot, with its fruit and two red packets. */
function mandarin() {
  const fruit = Array.from({ length: 13 }, (_, i) => {
    const y = 0.85 - (1.5 * (i + 0.5)) / 13;
    const a = i * 2.4;
    const q = Math.sqrt(1 - y * y);
    return nub([Math.sin(a) * q * 0.15, 0.37 + y * 0.14, Math.cos(a) * q * 0.15], [0.033, 0.033, 0.033], '#ff9c3a');
  });
  return mesh([
    cyl(0.11, 0.085, 0.13, RED, [0, 0.065, 0], 14),
    donut(0.11, 0.016, GOLD, [0, 0.13, 0], [Math.PI / 2, 0, 0], TAU, 18),
    donut(0.097, 0.009, GOLD, [0, 0.07, 0], [Math.PI / 2, 0, 0], TAU, 18),
    cyl(0.02, 0.025, 0.12, '#8a5a34', [0, 0.18, 0], 8),
    ball([0, 0.37, 0], [0.15, 0.14, 0.15], '#3f8f47'),
    ball([0.02, 0.45, 0.01], [0.09, 0.08, 0.09], '#4d9a3f'),
    ...fruit,
    ...facing([-0.06, 0.07].map((x, i) => box(0.042, 0.062, 0.014, 0.004, RED, [x, 0.29 + i * 0.05, 0.155]))),
    ...facing([-0.06, 0.07].map((x, i) => nub([x, 0.29 + i * 0.05, 0.166], [0.012, 0.012, 0.006], GOLD))),
  ]);
}

/** A great lantern on a stand: a curved red pole in a gold foot. */
const stand = () => mesh([
  cyl(0.085, 0.11, 0.045, GOLD, [0, 0.022, 0], 14),
  rod([[0, 0.02, 0], [-0.02, 0.4, 0], [0, 0.58, 0], [0.06, 0.66, 0], [0.13, 0.62, 0]], 0.018, RED, 12),
  nub([0.135, 0.62, 0], [0.024, 0.024, 0.024], GOLD),
  ...lantern(0.1, 0.45, { string: 0.08 }).map((g) => g.translate(0.135, 0, 0)),
]);

/** A lantern on a lamp post. */
const lampPiece = () => mesh(lantern(0.095, -0.1, { string: 0.03 }));

/** A round red edge with gold studs and blossoms, round a flower bed. */
const bedRim = () => mesh([
  donut(0.37, 0.036, RED, [0, 0.03, 0], [Math.PI / 2, 0, 0], TAU, 36),
  donut(0.41, 0.012, GOLD, [0, 0.02, 0], [Math.PI / 2, 0, 0], TAU, 36),
  ...Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU;
    return nub([Math.sin(a) * 0.37, 0.068, Math.cos(a) * 0.37], [0.02, 0.016, 0.02], GOLD);
  }),
  ...[-0.4, 0.8, 2.1].flatMap((a) => blossom(0.062, '#ff9dbb', '#ffd23e')
    .map((g) => g.rotateX(-0.9).rotateY(a).translate(Math.sin(a) * 0.39, 0.095, Math.cos(a) * 0.39))),
]);

/** The little lantern that a visitor holds: its place is the paw. Small enough to hang beside them and through nothing. */
const held = () => mesh([
  nub([0, 0, 0], [0.016, 0.016, 0.016], GOLD),
  ...lantern(0.05, -0.062, { string: 0.012, ribs: 2 }),
]);

/** Pip's: a red lantern round the pole of his flag, under its knob, to be seen from far. Its place is its foot. */
const poleLantern = () => mesh([
  cyl(0.04, 0.05, 0.08, GOLD, [0, 0.03, 0], 8),
  ...lantern(0.17, 0.2, { tassel: false, ribs: 3 }),
  nub([0, 0.37, 0], [0.03, 0.03, 0.03], GOLD),
]);

/** The great lantern on the roof of the tower beside the elephant. Nothing sits on her head in this feast. */
const towerLantern = () => mesh([
  cyl(0.05, 0.07, 0.2, GOLD, [0, 0.08, 0], 8),
  ...lantern(0.46, 0.55, { tassel: false, ribs: 5 }),
  nub([0, 1.0, 0], [0.07, 0.09, 0.07], GOLD),
]);

/* ------------------------------------------------------------------ the great blossom tree */

const PINKS = ['#ff9dbb', '#ffb9cb', '#ff8fae', '#ffc3d0', '#ff9dbb', '#ff7a9d'];

/** A cloud of blossom about [x, y, z]: a few large soft balls, with little flowers on the side that the child sees. */
function cloud([x, y, z], r, i) {
  const bumps = Array.from({ length: 9 }, (_, k) => {
    const a = k * 2.4 + i;
    const up = 0.75 - (1.3 * (k + 0.5)) / 9;
    const q = Math.sqrt(1 - up * up);
    return ball([x + Math.sin(a) * q * r * 0.72, y + up * r * 0.6, z + Math.cos(a) * q * r * 0.72],
      [r * 0.5, r * 0.42, r * 0.5], PINKS[(k + i) % PINKS.length]);
  });
  const flowers = Array.from({ length: 6 }, (_, k) => {
    const a = FACE - 1.2 + ((k * 0.47 + i * 0.13) % 2.4);
    const up = -0.3 + ((k * 0.37) % 0.9);
    const q = Math.sqrt(1 - up * up) * r * 1.06;
    return nub([x + Math.sin(a) * q, y + up * r * 0.66, z + Math.cos(a) * q], [0.05, 0.05, 0.05], k % 3 ? '#ffd9e4' : '#ffd23e');
  });
  /* A few small pointed leaves, as a peach has beside its flowers and a cherry in blossom has not. */
  const leaves = Array.from({ length: 4 }, (_, k) => {
    const a = FACE - 1.0 + ((k * 0.61 + i * 0.29) % 2.0);
    const up = 0.55 - ((k * 0.43 + i * 0.11) % 0.8);
    const q = Math.sqrt(1 - up * up) * r * 1.1;
    return nub([x + Math.sin(a) * q, y + up * r * 0.66, z + Math.cos(a) * q], [0.07, 0.032, 0.04], k % 2 ? '#5fb552' : '#4d9a3f');
  });
  return [ball([x, y, z], [r * 0.8, r * 0.62, r * 0.8], PINKS[i % PINKS.length]), ...bumps, ...flowers, ...leaves];
}

/** Where the clouds of the crown sit: [x, y, z, r]. */
const CROWN = [
  [0, 3.0, 0, 0.66], [-0.72, 2.5, 0.2, 0.52], [0.62, 2.62, -0.34, 0.54], [0.56, 2.36, 0.62, 0.48], [-0.34, 2.42, -0.66, 0.48],
  [-0.2, 2.26, 0.74, 0.42], [0.96, 2.18, 0.1, 0.4], [-0.98, 2.1, -0.28, 0.4],
];
/** Ribbons that hang from the crown: [how far round, how far out, height]. */
const RIBBONS = [
  [0.05, 0.9, 1.9], [0.75, 1.14, 2.02], [1.5, 1.12, 2.0], [2.3, 0.8, 1.9], [3.0, 1.1, 1.96], [3.9, 0.95, 1.86], [-0.95, 1.16, 1.86],
  [-1.75, 0.9, 1.98],
];
/** Lanterns that hang under the crown: [how far round, how far out, height, r]. */
const LANTERNS = [
  [-0.5, 1.22, 1.62, 0.17], [0.35, 1.0, 1.3, 0.2], [1.05, 1.28, 1.7, 0.17], [1.9, 1.05, 1.46, 0.18], [-1.35, 1.0, 1.36, 0.19],
  [-2.2, 1.1, 1.66, 0.16], [2.75, 1.0, 1.7, 0.16], [0.75, 0.66, 1.78, 0.14], [-0.2, 0.62, 1.9, 0.14],
];

function greatTree() {
  const bark = '#8a5a34';
  return group(mesh([
    cyl(1.22, 1.3, 0.24, RED, [0, 0.12, 0], 36),
    donut(1.24, 0.055, GOLD, [0, 0.25, 0], [Math.PI / 2, 0, 0], TAU, 48),
    donut(1.3, 0.035, GOLD, [0, 0.035, 0], [Math.PI / 2, 0, 0], TAU, 48),
    cyl(1.12, 1.12, 0.03, '#4d9a3f', [0, 0.25, 0], 32),
    ...Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * TAU;
      return nub([Math.sin(a) * 1.29, 0.14, Math.cos(a) * 1.29], [0.05, 0.05, 0.05], GOLD);
    }),
    rod([[0, 0.2, 0], [0.12, 0.8, 0], [-0.08, 1.45, 0.02], [0.04, 2.1, 0], [0, 2.8, 0]], 0.17, bark, 16),
    ...[[-0.5, 0.45], [0.5, -0.36], [0.4, 0.52], [-0.28, -0.5]].map(([x, z], i) =>
      rod([[0, 1.2 + i * 0.18, 0], [x * 0.7, 1.8 + i * 0.12, z * 0.7], [x * 1.35, 2.2 + i * 0.08, z * 1.35]], 0.07, bark, 8)),
    ...[[-1.0, 0.3], [0.95, 0.15], [0.2, -0.9]].map(([x, z]) => rod([[0, 1.5, 0], [x * 0.55, 2.0, z * 0.55], [x, 2.1, z]], 0.05, bark, 8)),
    ...CROWN.flatMap(([x, y, z, r], i) => cloud([x, y, z], r, i)),
    ...LANTERNS.flatMap(([a, far, y, r]) => lantern(r, y, { string: 2.25 - y - r, ribs: 3 }).map((g) => g.translate(Math.sin(a) * far, 0, Math.cos(a) * far))),
    /* Red ribbons with no writing on them: eight, never four, which sounds like the word for death. Six mandarin trees. */
    ...RIBBONS.flatMap(([a, far, y]) => [
      box(0.07, 0.34, 0.012, 0.004, RED, [0, y - 0.17, 0]).rotateY(a).translate(Math.sin(a) * far, 0, Math.cos(a) * far),
      nub([Math.sin(a) * far, y, Math.cos(a) * far], [0.03, 0.03, 0.03], GOLD),
    ]),
  ]), ...[-0.75, 0.15, 1.6, 2.3, 3.5, 4.6].map((a) => {
    const pot = mandarin();
    pot.scale.setScalar(1.25);
    pot.position.set(Math.sin(a) * 1.08, 0.25, Math.cos(a) * 1.08);
    return pot;
  }));
}

const piece = (name, make) => ({ name: `lunar-${name}`, set: 'theme-lunar', outline: false, frames: { e: make } });

export default [
  piece('cord', cord),
  piece('light0', light(LAMP_GOLD)),
  piece('light1', light(LAMP_RED)),
  piece('light2', light(LAMP_ORANGE)),
  piece('hang', hang),
  piece('top', top),
  piece('hub', hub),
  piece('post', post),
  piece('foot0', mandarin),
  piece('foot1', stand),
  piece('lamp', lampPiece),
  piece('rim', bedRim),
  piece('hat', held),
  piece('pip', poleLantern),
  piece('giant', towerLantern),
  piece('wonder', greatTree),
];
