/**
 * @file The insects of the hours (docs/rides/sun-clock.md): the bee with her stripes and two clear wings, the butterfly
 * with broad round wings, the dragonfly with a long thin tail and four long wings. Wings have their root at the
 * origin and reach out to one side.
 */
import { INK } from '../../../kit/index.js';
import { blade, pea, stick } from './low.js';
import { live } from './model.js';

const eyes = (y, z, x, r) => [-1, 1].map((s) => pea([x * s, y, z], [r, r, r * 0.8], INK, 0));

const bee = () => {
  const wing = (s) => [
    blade([[0, 0, 0.015], [s * 0.07, 0.006, 0.055], [s * 0.15, 0, 0.02], [s * 0.13, 0, -0.04], [s * 0.05, 0, -0.045]], '#dcf2ff'),
    stick([[0, 0, 0.015], [s * 0.09, 0.008, 0.035]], 0.006, '#8fb6d0', 1),
  ];
  return {
    body: () => [
      pea([0, 0.01, 0.04], [0.085, 0.082, 0.08], '#ffd23e'),
      pea([0, 0, -0.04], [0.092, 0.09, 0.055], '#2c2a3a'),
      pea([0, -0.005, -0.1], [0.085, 0.082, 0.055], '#ffd23e'),
      pea([0, -0.015, -0.155], [0.055, 0.052, 0.045], '#2c2a3a'),
      pea([0, 0.03, 0.13], [0.066, 0.065, 0.058], '#2c2a3a'),
      ...[-1, 1].flatMap((s) => [
        pea([s * 0.034, 0.045, 0.172], [0.022, 0.028, 0.016], '#ffffff', 0),
        pea([s * 0.034, 0.045, 0.186], [0.011, 0.016, 0.008], INK, 0),
        stick([[s * 0.02, 0.08, 0.15], [s * 0.05, 0.14, 0.2]], 0.008, '#2c2a3a', 1),
      ]),
    ],
    wingL: () => wing(1),
    wingR: () => wing(-1),
  };
};

const butterfly = () => {
  const wing = (s) => [
    // a large fore wing and a round hind wing, with a great spot on each
    blade([[0, 0, 0.02], [s * 0.1, 0, 0.19], [s * 0.245, 0, 0.215], [s * 0.3, 0, 0.12], [s * 0.235, 0, 0.0], [s * 0.055, 0, -0.01]], '#ff8f2e'),
    blade([[0, 0, -0.01], [s * 0.17, 0, -0.01], [s * 0.215, 0, -0.09], [s * 0.155, 0, -0.16], [s * 0.055, 0, -0.135]], '#ffd23e'),
    pea([s * 0.21, 0.004, 0.128], [0.046, 0.007, 0.046], '#fff6da', 0),
    pea([s * 0.128, 0.004, -0.082], [0.04, 0.007, 0.04], '#c0392b', 0),
  ];
  return {
    body: () => [
      pea([0, 0, -0.03], [0.028, 0.03, 0.11], '#4a3226'),
      pea([0, 0.015, 0.1], [0.038, 0.038, 0.038], '#4a3226'),
      ...eyes(0.025, 0.128, 0.022, 0.012),
      ...[-1, 1].flatMap((s) => [
        stick([[s * 0.015, 0.045, 0.11], [s * 0.065, 0.13, 0.17]], 0.006, '#4a3226', 1),
        pea([s * 0.065, 0.132, 0.172], [0.014, 0.014, 0.014], '#4a3226', 0),
      ]),
    ],
    wingL: () => wing(1),
    wingR: () => wing(-1),
  };
};

const dragonfly = () => {
  const wing = (s, long, broad) => [
    blade([[0, 0, 0.008], [s * long * 0.35, 0, broad], [s * long * 0.85, 0, broad * 0.9], [s * long, 0, 0], [s * long * 0.8, 0, -broad * 0.5],
      [s * long * 0.2, 0, -broad * 0.3]], '#cfeeff'),
    stick([[0, 0.002, 0.006], [s * long * 0.9, 0.002, broad * 0.6]], 0.006, '#3d7fa0', 1),
  ];
  return {
    body: () => [
      pea([0, 0, 0.015], [0.042, 0.045, 0.07], '#2fbf8f'),
      // the long thin tail in rings
      ...[0, 1, 2, 3, 4].map((i) => pea([0, 0.004 * i, -0.085 - i * 0.055], [0.022 - i * 0.0015, 0.022, 0.035], i % 2 ? '#2c5f8a' : '#2fbf8f', i ? 0 : 1)),
      // a big head, most of it eyes
      pea([0, 0.012, 0.1], [0.042, 0.04, 0.035], '#2fbf8f'),
      ...[-1, 1].map((s) => pea([s * 0.042, 0.022, 0.115], [0.038, 0.038, 0.034], '#2c5f8a')),
    ],
    foreL: () => wing(1, 0.27, 0.045),
    foreR: () => wing(-1, 0.27, 0.045),
    hindL: () => wing(1, 0.24, 0.055),
    hindR: () => wing(-1, 0.24, 0.055),
  };
};

export default [live('bee', bee()), live('butterfly', butterfly()), live('dragonfly', dragonfly())];
