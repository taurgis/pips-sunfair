/** @file What the plants and rocks of the first pixel park share. */
import { ball, cone, cyl } from '../../kit/index.js';

const big = (c, r, colour) => ball(c, r, colour, { seg: [18, 12] });

/** `girth`: how wide, as a part of the pine of the sketch. */
export const pine = (snow, girth = 1) => [
  cyl(0.09, 0.13, 0.5, '#8a5a34', [0, 0.25, 0], 8),
  ...[
    [0.72, 0.85, 0.85],
    [0.58, 0.75, 1.35],
    [0.4, 0.65, 1.8],
  ].map(([r, h, y]) => [r * girth, h, y]).flatMap(([r, h, y]) => [
    cone(r, h, snow ? '#4f9a86' : '#3f8f5a', [0, y, 0], 12),
    ...(snow ? [cone(r * 0.72, h * 0.62, '#ffffff', [0, y + h * 0.22, 0], 12)] : []),
  ]),
];

/**
 * A patch of bare ground under a plant or a stone, ragged at its edge. It lies flatter than a visitor's feet are high,
 * so it does not count for where somebody may walk; it reaches `radius` from the middle.
 */
export const patch = (radius, colour) => [
  cyl(radius * 0.86, radius * 0.86, 0.024, colour, [0, 0.012, 0], 16),
  ...Array.from({ length: 5 }, (_, i) => {
    const a = i * 1.35 + 0.4;
    return cyl(radius * 0.34, radius * 0.34, 0.02, colour, [Math.sin(a) * radius * 0.66, 0.01, Math.cos(a) * radius * 0.66], 9);
  }),
];
export const SAND = '#e8c98c';

export const stone = (c, l) => [
  big([0, 0.2, 0], [0.42, 0.32, 0.36], c),
  big([0.32, 0.12, 0.14], [0.24, 0.18, 0.22], l),
  big([-0.26, 0.1, 0.2], [0.2, 0.14, 0.18], c),
];
