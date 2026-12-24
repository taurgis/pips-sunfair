/**
 * @file The birds of the hours (docs/rides/sun-clock.md): the rooster with his comb and arching tail, the duck with her
 * flat bill and web feet, the swallow with long pointed wings and a forked tail, the owl with her round face. Each part
 * round its own joint: +z to the front, +x to the bird's left (render/rides/sun-clock-walkers.js and -flyers.js).
 */
import { INK } from '../../../kit/index.js';
import { blade, pea, stick, taper } from './low.js';
import { live } from './model.js';

const eyes = (y, z, x, r = 0.016) => [-1, 1].map((s) => pea([x * s, y, z], [r, r * 1.15, r * 0.7], INK, 0));
/** A beak: a point forward from `z`, `long` and `wide`. */
const beak = (y, z, long, wide, colour) => [
  blade([[-wide, y, z], [0, y + wide * 0.7, z], [0, y, z + long]], colour),
  blade([[wide, y, z], [0, y + wide * 0.7, z], [0, y, z + long]], colour),
  blade([[-wide, y, z], [wide, y, z], [0, y, z + long]], colour),
];

/* ---------------------------------------------------------------- the rooster */

const RUST = '#d4572f';
const rooster = {
  body: () => [pea([0, 0.02, 0], [0.11, 0.11, 0.14], '#e8802f'), pea([0, -0.03, 0.05], [0.09, 0.08, 0.09], '#b84a2a')],
  head: () => [
    taper([[0, -0.04, -0.02], [0, 0.03, 0.01], [0, 0.085, 0.025]], 0.065, 0.04, '#ffb52e'),
    pea([0, 0.1, 0.035], [0.058, 0.06, 0.06], '#ffb52e'),
    // the comb: three points on top, and the wattle below the beak
    blade([[0, 0.14, -0.015], [0, 0.215, -0.02], [0, 0.175, 0.012], [0, 0.23, 0.03], [0, 0.18, 0.048], [0, 0.21, 0.078], [0, 0.14, 0.08]], '#ff4f45'),
    pea([0, 0.045, 0.088], [0.022, 0.04, 0.018], '#ff4f45', 0),
    ...beak(0.098, 0.085, 0.07, 0.022, '#ffd23e'),
    ...eyes(0.115, 0.075, 0.04),
  ],
  // long sickle feathers that rise and fall back over
  tail: () => [[-0.04, '#2f8f6a', 0.9], [0.0, '#2c5f8a', 1], [0.04, '#2f8f6a', 0.85]].flatMap(([x, colour, k]) => [
    blade([[x * 0.4, -0.04, 0], [x, 0.13 * k, -0.05], [x * 1.3, 0.21 * k, -0.13], [x * 1.5, 0.15 * k, -0.21], [x * 1.4, 0.05 * k, -0.2],
      [x * 1.2, 0.12 * k, -0.13], [x * 0.6, 0.0, -0.06]], colour),
  ]),
  wingL: () => [pea([0.012, -0.04, -0.01], [0.03, 0.065, 0.1], RUST), blade([[0.02, -0.02, -0.06], [0.025, -0.1, -0.12], [0.02, -0.08, 0.0]], '#8a3a20')],
  wingR: () => [pea([-0.012, -0.04, -0.01], [0.03, 0.065, 0.1], RUST), blade([[-0.02, -0.02, -0.06], [-0.025, -0.1, -0.12], [-0.02, -0.08, 0.0]], '#8a3a20')],
  leg: () => [
    stick([[0, 0.02, 0], [0, -0.14, 0]], 0.016, '#ffc53d', 1),
    ...[-0.045, 0, 0.045].map((x) => stick([[0, -0.14, 0], [x, -0.145, 0.05]], 0.011, '#ffc53d', 1)),
  ],
};

/* ---------------------------------------------------------------- the duck */

const duck = {
  body: () => [
    pea([0, 0.01, -0.01], [0.125, 0.1, 0.17], '#fff3dc'),
    pea([0, -0.01, 0.09], [0.1, 0.09, 0.09], '#fff3dc'),
  ],
  head: () => [
    taper([[0, -0.03, -0.01], [0, 0.06, 0.02], [0, 0.125, 0.02]], 0.05, 0.036, '#fff3dc'),
    pea([0, 0.15, 0.03], [0.068, 0.068, 0.072], '#fff3dc'),
    // the flat, broad bill
    pea([0, 0.128, 0.122], [0.05, 0.018, 0.064], '#ff9c3a'),
    ...eyes(0.175, 0.083, 0.043),
  ],
  tail: () => [
    blade([[-0.05, -0.02, 0.02], [0.05, -0.02, 0.02], [0, 0.085, -0.07]], '#fff3dc'),
    blade([[0, -0.03, 0.02], [0, 0.085, -0.07], [0, 0.03, 0.04]], '#e9dcc3'),
  ],
  wingL: () => [pea([0.01, -0.02, -0.02], [0.028, 0.06, 0.11], '#e9dcc3')],
  wingR: () => [pea([-0.01, -0.02, -0.02], [0.028, 0.06, 0.11], '#e9dcc3')],
  foot: () => [
    stick([[0, 0.04, 0], [0, -0.07, 0]], 0.018, '#ff8f2e', 1),
    blade([[0, -0.072, -0.01], [0.055, -0.078, 0.075], [0.02, -0.078, 0.06], [0, -0.078, 0.085], [-0.02, -0.078, 0.06], [-0.055, -0.078, 0.075]], '#ff8f2e'),
  ],
};

/* ---------------------------------------------------------------- the swallow */

const NAVY = '#2c3f7a';
const swallowWing = (s) => [
  blade([[0, 0, 0.05], [s * 0.16, 0.006, 0.05], [s * 0.36, 0, -0.085], [s * 0.15, 0, -0.035], [0, 0, -0.055]], NAVY),
];
const swallow = {
  body: () => [
    pea([0, 0, 0], [0.058, 0.055, 0.13], NAVY),
    pea([0, -0.02, 0.015], [0.052, 0.045, 0.1], '#fff3dc'),
    pea([0, 0.02, 0.12], [0.052, 0.05, 0.052], NAVY),
    pea([0, -0.002, 0.15], [0.032, 0.026, 0.026], '#d4572f', 0),
    ...beak(0.018, 0.165, 0.04, 0.012, '#3a3a3a'),
    ...eyes(0.035, 0.148, 0.03, 0.012),
  ],
  wingL: () => swallowWing(1),
  wingR: () => swallowWing(-1),
  // one streamer of the fork; the show puts two, splayed
  fork: () => [blade([[-0.016, 0, 0.02], [0.016, 0, 0.02], [0, 0, -0.22]], NAVY)],
};

/* ---------------------------------------------------------------- the owl */

const BROWN = '#8a5a34';
const owlWing = (s) => [
  blade([[0, 0.04, 0.02], [s * 0.14, 0.05, 0.02], [s * 0.27, 0.0, -0.03], [s * 0.23, -0.055, -0.04], [s * 0.15, -0.045, -0.035],
    [s * 0.08, -0.085, -0.035], [0, -0.07, -0.02]], BROWN),
];
const owl = {
  body: () => [
    pea([0, 0, 0], [0.14, 0.17, 0.12], BROWN),
    pea([0, -0.03, 0.055], [0.1, 0.13, 0.08], '#f3dcb4'),
    ...[[-0.04, 0.0], [0.04, -0.02], [0, -0.07]].map(([x, y]) => pea([x, y, 0.133], [0.016, 0.012, 0.008], BROWN, 0)),
  ],
  head: () => [
    pea([0, 0.06, 0], [0.135, 0.11, 0.11], BROWN),
    // a flat round face with great eyes, and ear tufts
    ...[-1, 1].flatMap((s) => [
      pea([s * 0.055, 0.06, 0.085], [0.062, 0.068, 0.03], '#f3dcb4'),
      pea([s * 0.052, 0.066, 0.112], [0.034, 0.036, 0.012], '#ffd23e'),
      pea([s * 0.052, 0.066, 0.125], [0.018, 0.02, 0.008], INK, 0),
      blade([[s * 0.05, 0.14, 0.02], [s * 0.125, 0.11, 0.02], [s * 0.14, 0.215, 0.0]], BROWN),
    ]),
    ...beak(0.038, 0.105, 0.04, 0.02, '#ffb52e').map((g) => g.rotateX(0.5).translate(0, 0.05, -0.012)),
  ],
  lids: () => [-1, 1].map((s) => pea([s * 0.052, 0.066, 0.129], [0.038, 0.04, 0.01], '#c78d5c', 0)),
  wingL: () => owlWing(1),
  wingR: () => owlWing(-1),
  foot: () => [blade([[0, 0.01, 0], [-0.04, -0.045, 0.045], [-0.012, -0.04, 0.035], [0, -0.048, 0.055], [0.012, -0.04, 0.035],
    [0.04, -0.045, 0.045]], '#ffb52e')],
};

export default [
  live('rooster', rooster), live('duck', duck), live('swallow', swallow), live('owl', owl),
];
