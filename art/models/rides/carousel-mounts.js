/**
 * @file What the carousel carries (docs/rides/carousel.md): the horses in a gallop, white and cream, the chariot
 * and the brass pole. Each is a live part of its own that the movement places (render/rides/carousel.js), so that a
 * later ride can put a horse on another one. A horse stands with its pole at the middle and looks to +z; its
 * rider sits behind the pole (shared/seats.js).
 */
import { INK, both, group, mesh, role } from '../../kit/index.js';
import { faces } from './carousel-turning.js';
import { CAROUSEL } from '../../../src/render/rides/carousel.js';
import { BESIDE, STRADDLE } from '../../../src/shared/seats.js';

const GOLD = role('trim');
const TAU = Math.PI * 2;

/**
 * A skin of flat faces over rings along a path in the y-z plane: `n` sides, one ring at each [point, across, up].
 * `ends`: which of the two to close; an end that is stuck in something else stays open.
 */
function loft(colour, n, sections, ends = [true, true]) {
  const rings = sections.map(([p, across, up = across], i) => {
    const [from, to] = [sections[Math.max(0, i - 1)][0], sections[Math.min(sections.length - 1, i + 1)][0]];
    const long = Math.hypot(to[1] - from[1], to[2] - from[2]);
    const [ty, tz] = [(to[1] - from[1]) / long, (to[2] - from[2]) / long];
    return Array.from({ length: n }, (_, k) => {
      // From the top round, so that left and right are alike.
      const a = TAU / 4 + (k / n) * TAU;
      return [p[0] + Math.cos(a) * across, p[1] + Math.sin(a) * up * tz, p[2] - Math.sin(a) * up * ty];
    });
  });
  const sides = rings.slice(1).flatMap((ring, i) => ring.map((_, k) => [rings[i][k], rings[i][(k + 1) % n], ring[(k + 1) % n], ring[k]]));
  const caps = [[...rings[0]].reverse(), rings[rings.length - 1]].filter((_, i) => ends[i]);
  return faces(colour, ...sides, ...caps);
}

/** A thin flat shape that shows from both sides. */
const flat = (colour, ...corners) => faces(colour, corners, [...corners].reverse());

/** A flat shape that only shows from one side: the one that looks along `sign` of the axis (0 x, 1 y). */
function facing(axis, sign, colour, ...corners) {
  const [a, b, c] = corners;
  const [i, j] = [(axis + 1) % 3, (axis + 2) % 3];
  const turned = (b[i] - a[i]) * (c[j] - a[j]) - (b[j] - a[j]) * (c[i] - a[i]);
  return faces(colour, turned * sign > 0 ? corners : [...corners].reverse());
}

/** A leg in two joints, thick at the top, with a hoof. */
const leg = ([hip, knee, ankle, toe], coat, hoof) => [
  loft(coat, 3, [[hip, 0.052], [knee, 0.031], [ankle, 0.025]], [false, false]),
  loft(hoof, 3, [[ankle, 0.028], [toe, 0.036]], [false, true]),
];

/** The round shapes of a horse's body and head, centre and radii: the test that a rider cuts into none reads them. */
export const HORSE = Object.freeze({
  body: Object.freeze([
    { at: [0, 0.37, -0.13], r: [0.096, 0.108, 0.21] },
    { at: [0, 0.395, 0.025], r: [0.088, 0.118, 0.105] },
    { at: [0, 0.395, -0.275], r: [0.096, 0.108, 0.115] },
    { at: [0, 0.73, 0.235], r: [0.066, 0.074, 0.095] },
    { at: [0, 0.672, 0.318], r: [0.048, 0.048, 0.072] },
  ]),
});

/**
 * A carved horse: a high neck, a long muzzle, a flying mane and tail, saddle, reins and stirrups. Few flat faces, so
 * that it is kept whole at normal zoom: a thinned-out horse lost its eyes and mane.
 */
function horse(coat, mane, saddle) {
  const top = CAROUSEL.saddle;
  const seat = -STRADDLE.reach;
  const { foot } = STRADDLE;
  const red = role('roof1');
  const spikes = [0, 1, 2].map((i) => {
    const [y, z] = [0.785 - i * 0.12, 0.157 - i * 0.056];
    return flat(mane, [0, y + 0.03, z + 0.012], [0, y - 0.01, z - 0.12], [0, y - 0.12, z - 0.026]);
  });
  return mesh([
    // Rump, back, belly and chest, then the neck and the head with its long muzzle.
    loft(coat, 6, [[[0, 0.4, -0.375], 0.055, 0.06], [[0, 0.385, -0.27], 0.105, 0.097], [[0, 0.375, 0], 0.096, 0.106], [[0, 0.41, 0.12], 0.05, 0.07]]),
    loft(coat, 5, [
      [[0, 0.43, 0.06], 0.07, 0.085], [[0, 0.66, 0.17], 0.046, 0.062], [[0, 0.76, 0.225], 0.058, 0.066], [[0, 0.648, 0.382], 0.03, 0.033],
    ], [false, true]),
    ...both((s) => [
      flat(coat, [0.022 * s, 0.805, 0.19], [0.062 * s, 0.79, 0.2], [0.058 * s, 0.875, 0.175]),
      facing(0, s, INK, [0.064 * s, 0.785, 0.245], [0.064 * s, 0.742, 0.224], [0.06 * s, 0.738, 0.278]),
    ]),
    // The mane along the neck, and the flying tail.
    ...spikes,
    loft(mane, 3, [[[0, 0.43, -0.36], 0.025], [[0, 0.42, -0.47], 0.058], [[0, 0.2, -0.43], 0.008]], [false, true]),
    // Legs in a gallop: the front ones bent and lifted, the hind ones stretched back.
    ...leg([[0.052, 0.34, 0.05], [0.055, 0.25, 0.14], [0.055, 0.18, 0.135], [0.055, 0.135, 0.135]], coat, mane),
    ...leg([[-0.052, 0.34, 0.05], [-0.055, 0.29, 0.17], [-0.055, 0.2, 0.205], [-0.055, 0.155, 0.215]], coat, mane),
    ...leg([[0.055, 0.35, -0.29], [0.06, 0.22, -0.27], [0.06, 0.135, -0.34], [0.06, 0.102, -0.365]], coat, mane),
    ...leg([[-0.055, 0.35, -0.29], [-0.06, 0.23, -0.31], [-0.06, 0.15, -0.395], [-0.06, 0.12, -0.425]], coat, mane),
    // Saddle blanket over the back and down the sides, the saddle's pommel and cantle, the girth.
    facing(1, 1, saddle, [-0.075, top - 0.004, seat - 0.11], [0.075, top - 0.004, seat - 0.11], [0.075, top - 0.004, seat + 0.1],
      [-0.075, top - 0.004, seat + 0.1]),
    ...both((s) => [
      facing(0, s, saddle, [0.075 * s, top - 0.004, seat + 0.1], [0.075 * s, top - 0.004, seat - 0.11], [0.112 * s, top - 0.15, seat - 0.09],
        [0.112 * s, top - 0.15, seat + 0.08]),
      facing(0, s, GOLD, [0.113 * s, top - 0.15, seat - 0.09], [0.113 * s, top - 0.15, seat + 0.08], [0.11 * s, top - 0.175, seat - 0.005]),
      // A stirrup under the rider's foot, on its strap.
      facing(0, s, role('base', 'dark'), [0.114 * s, top - 0.09, seat + 0.01], [0.114 * s, top - 0.09, seat - 0.02],
        [foot.aside * s, top + foot.up, seat + foot.ahead]),
      flat(GOLD, [foot.aside * s, top + foot.up + 0.03, seat + foot.ahead], [foot.aside * s, top + foot.up - 0.02, seat + foot.ahead - 0.035],
        [foot.aside * s, top + foot.up - 0.02, seat + foot.ahead + 0.035]),
      // The reins from the bit to the front of the saddle.
      flat(red, [0.038 * s, 0.67, 0.345], [0.038 * s, 0.645, 0.335], [0.07 * s, top + 0.01, seat + 0.11]),
    ]),
    loft(GOLD, 3, [[[0, top - 0.01, seat - 0.095], 0.045, 0.016], [[0, top + 0.035, seat - 0.115], 0.03, 0.01]], [false, true]),
  ]);
}

/** A block without its underside, its top in a colour of its own where one is given. */
function slab(colour, [w, h, d], [x, y, z], top = colour) {
  const [l, r, b, t, far, near] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2];
  return [
    faces(top, [[l, t, far], [l, t, near], [r, t, near], [r, t, far]]),
    faces(
      colour,
      [[l, b, near], [r, b, near], [r, t, near], [l, t, near]],
      [[r, b, far], [l, b, far], [l, t, far], [r, t, far]],
      [[r, b, near], [r, b, far], [r, t, far], [r, t, near]],
      [[l, b, far], [l, b, near], [l, t, near], [l, t, far]],
    ),
  ];
}

/** A roll that lies across, from side to side. */
function roll(colour, [x, y, z], r, half, n) {
  const end = (side) => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * TAU;
    return [x + side * half, y + Math.cos(a) * r, z + Math.sin(a) * r];
  });
  const [from, to] = [end(-1), end(1)];
  const sides = from.map((_, k) => [from[k], from[(k + 1) % n], to[(k + 1) % n], to[k]]);
  return faces(colour, ...sides, to, [...from].reverse());
}

/** A low sledge with high curled sides: two sit side by side. Low on the outer side (-x), where they get in. */
function chariot() {
  const bench = CAROUSEL.bench;
  const body = role('car2');
  const half = BESIDE / 2 + 0.15;
  // A curl: a gold scroll with a heart of the body's colour on its outer face.
  const curl = (s, z, y, r) => [
    roll(GOLD, [(half - 0.02) * s, y, z], r, 0.028, 6),
    facing(0, s, body, ...[0, 1, 2, 3].map((k) => [s * (half + 0.01), y + Math.cos((k / 4) * TAU) * r * 0.55, z + Math.sin((k / 4) * TAU) * r * 0.55])),
  ];
  const crest = (x, high) => flat(body, [x - half / 3, 0.34, -0.24], [x + half / 3, 0.34, -0.24], [x + half / 5, 0.34 + high, -0.24], [x, 0.36 + high, -0.24],
    [x - half / 5, 0.34 + high, -0.24]);
  const badge = (z) => facing(2, 1, GOLD, [0, 0.33, z], [0.035, 0.29, z], [0, 0.25, z], [-0.035, 0.29, z]);
  const x = half - 0.08;
  return mesh([
    ...slab(role('car2', 'dark'), [half * 2, 0.05, 0.58], [0, 0.035, 0.01]),
    // The bench with its cushion, and its back with a crest.
    ...slab(body, [half * 2 - 0.08, 0.105, 0.2], [0, bench - 0.0525, -0.07], role('cloth')),
    ...slab(body, [half * 2, 0.3, 0.06], [0, 0.2, -0.24]),
    crest(-half * 0.64, 0.05),
    crest(0, 0.08),
    crest(half * 0.64, 0.05),
    badge(-0.208),
    // The sides: the inner one high and curled, the outer one low.
    ...slab(body, [0.05, 0.22, 0.5], [half - 0.02, 0.15, -0.01]),
    ...slab(body, [0.05, 0.09, 0.44], [-half + 0.02, 0.08, 0]),
    ...curl(1, -0.2, 0.3, 0.065),
    ...curl(-1, -0.2, 0.33, 0.058),
    // The front, curled up like a sledge, with a rail to hold.
    ...slab(body, [half * 2, 0.17, 0.05], [0, 0.12, 0.295]),
    roll(body, [0, 0.21, 0.325], 0.055, half, 6),
    roll(GOLD, [0, 0.278, 0.265], 0.016, half - 0.06, 3),
    ...both((s) => loft(GOLD, 3, [[[(half - 0.09) * s, 0.2, 0.265], 0.012], [[(half - 0.09) * s, 0.278, 0.265], 0.012]], [false, false])),
    // Runners.
    ...both((s) => loft(GOLD, 3, [
      [[x * s, 0.015, -0.3], 0.018], [[x * s, 0.014, 0.22], 0.018], [[x * s, 0.05, 0.365], 0.018], [[x * s, 0.13, 0.38], 0.012],
    ], [false, true])),
  ]);
}

/** Twisted brass, from the floor into the roof: four faces that wind round, light and dark by turns. */
function pole() {
  const length = CAROUSEL.arms - CAROUSEL.deck - 0.04;
  const parts = 4;
  const at = (i, k, y = (i / parts) * length, r = STRADDLE.pole) => {
    const a = ((k + i) / 4) * TAU;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  const side = (odd) => faces(odd ? role('trim', 'light') : GOLD, ...Array.from({ length: parts * 2 }, (_, n) => {
    const [i, k] = [n >> 1, (n % 2) * 2 + odd];
    return [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
  }));
  const foot = [0, 1, 2, 3].map((k) => [at(0, k, 0, 0.055), at(0, k + 1, 0, 0.055), at(0, k + 1, 0.035, 0.045), at(0, k, 0.035, 0.045)]);
  return mesh([side(0), side(1), faces(role('post'), ...foot, [0, 1, 2, 3].map((k) => at(0, k, 0.035, 0.045)))]);
}

/**
 * What moves is drawn live from its shape. Each is made within `keep` triangles, so that nothing is thinned out close
 * by, and within `far` at the smallest size, a quarter as many pixels each way: a running ride with its riders stays
 * within its triangles (docs/architecture.md).
 */
const live = (name, big, keep, far, make) => ({
  name, set: 'meadow', live: true, outline: false, ride: { big, keep, cap: [0, 0, far] }, frames: {}, shapes: { e: () => group(make()) },
});

export default [
  live('carousel-horse', 0.16, 224, 120, () => horse('#ffffff', '#c98f5a', role('car1'))),
  live('carousel-horse-cream', 0.16, 224, 120, () => horse('#ffdca8', '#8a5a34', role('roof1'))),
  live('carousel-chariot', 0.16, 224, 120, chariot),
  live('carousel-pole', 0.05, 42, 32, pole),
];
