/** @file What the trees, flowers and rocks of the first pixel park share. */
import { ball, cone, cyl, nub, rod } from '../../kit/index.js';

const TAU = Math.PI * 2;
const big = (c, r, colour) => ball(c, r, colour, { seg: [18, 12] });

export const flower = (c, tall, r = 0.2, heart = '#8a5a34') => [
  rod(
    [
      [0, 0, 0],
      [0.03, tall * 0.5, 0],
      [0, tall, 0],
    ],
    0.035,
    '#4d9a3f',
    6,
  ),
  ...Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU;
    return ball([Math.sin(a) * r, tall + Math.cos(a) * r, 0.03], [r * 0.34, r * 0.55, 0.04], c, { seg: [8, 6], rot: [0, 0, -a] });
  }),
  nub([0, tall, 0.07], [r * 0.6, r * 0.6, 0.07], heart),
  nub([0.14, tall * 0.45, 0.02], [0.15, 0.04, 0.08], '#6cc35a'),
  nub([-0.14, tall * 0.3, 0.02], [0.15, 0.04, 0.08], '#6cc35a'),
];

export const pine = (snow) => [
  cyl(0.09, 0.13, 0.5, '#8a5a34', [0, 0.25, 0], 8),
  ...[
    [0.72, 0.85, 0.85],
    [0.58, 0.75, 1.35],
    [0.4, 0.65, 1.8],
  ].flatMap(([r, h, y]) => [
    cone(r, h, snow ? '#4f9a86' : '#3f8f5a', [0, y, 0], 12),
    ...(snow ? [cone(r * 0.72, h * 0.62, '#ffffff', [0, y + h * 0.22, 0], 12)] : []),
  ]),
];

export const stone = (c, l) => [
  big([0, 0.2, 0], [0.42, 0.32, 0.36], c),
  big([0.32, 0.12, 0.14], [0.24, 0.18, 0.22], l),
  big([-0.26, 0.1, 0.2], [0.2, 0.14, 0.18], c),
];
