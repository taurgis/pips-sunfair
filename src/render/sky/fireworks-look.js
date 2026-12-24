/**
 * @file What the fireworks look like: the colours, the shapes and the order of the evening. A theme changes
 * these lists and nothing else; how a rocket flies and fades is in fireworks.js.
 */
import { rnd } from '../../core/world/noise.js';

export const COLOURS = Object.freeze({
  gold: [1, 0.82, 0.32], rose: [1, 0.42, 0.55], sky: [0.42, 0.82, 1], lilac: [0.82, 0.6, 1],
  mint: [0.5, 1, 0.62], orange: [1, 0.58, 0.25], white: [1, 0.98, 0.9],
});

const TAU = Math.PI * 2;

/**
 * `n` points round a curve, as [across, up, which of the colours of the rocket] with a reach of about 1. A
 * little rough, so that it is made of sparks and not drawn with compasses.
 */
function around(n, at, far, colour, rough = 0.05) {
  return Array.from({ length: n }, (_, i) => {
    const [a, b] = at(((i + colour * 0.5) % n) / n);
    const reach = far * (1 - rough + rnd(i, colour + 1, 12) * rough * 2);
    return [a * reach, b * reach, colour];
  });
}

const circle = (f) => [Math.cos(f * TAU), Math.sin(f * TAU)];
const heart = (f) => {
  const a = f * TAU;
  return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
};
/** A star of five points: along its ten sides. */
const star = (f) => {
  const side = Math.floor(f * 10);
  const corner = (k) => [Math.sin((k / 10) * TAU) * (k % 2 ? 0.46 : 1.1), Math.cos((k / 10) * TAU) * (k % 2 ? 0.46 : 1.1)];
  const [a, b] = [corner(side), corner(side + 1)];
  return [a[0] + (b[0] - a[0]) * (f * 10 - side), a[1] + (b[1] - a[1]) * (f * 10 - side)];
};

/** A blossom of five round petals: far out in the middle of a petal, close in between two. */
const blossom = (f) => {
  const a = f * TAU;
  const r = 0.46 + 0.64 * Math.abs(Math.sin(a * 2.5)) ** 0.6;
  return [Math.sin(a) * r, Math.cos(a) * r];
};
/** A pumpkin: a wide round with its ribs, two happy eyes, a laughing mouth and a stem. Colour 0 the skin, 1 the face. */
const pumpkin = [
  ...around(78, (f) => [Math.sin(f * TAU) * 1.12, Math.cos(f * TAU) * (0.86 - 0.07 * Math.exp(-(((Math.min(f, 1 - f)) * 14) ** 2)))], 1, 0, 0.02),
  ...[-0.45, 0.45].flatMap((x) => around(26, (f) => [(x + Math.sin(f * TAU) * 0.12) / 1, Math.cos(f * TAU) * 0.82], 1, 0, 0.01)
    .filter(([a, b]) => Math.abs(a) < 1.1 && Math.abs(b) < 0.8)),
  ...[-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => [s * 0.4 + (i - 4) * 0.05, 0.16 + 0.2 * (1 - ((i - 4) / 4) ** 2), 1])),
  ...Array.from({ length: 17 }, (_, i) => [(i - 8) * 0.078, -0.46 + 0.3 * ((i - 8) / 8) ** 2, 1]),
  ...Array.from({ length: 11 }, (_, i) => [(i - 5) * 0.11, -0.19 - 0.06 * (1 - ((i - 5) / 5) ** 2), 1]),
  ...Array.from({ length: 8 }, (_, i) => [0.04 * i * (i / 8), 0.88 + i * 0.05, 2]),
];

/** The white middle of every burst. Colour 2 is white. */
const middle = (n, at, far) => around(n, at, far, 2, 0.35);

/** The shapes: their sparks, how much they fall, how many dots their tails have and how far apart those are. */
export const SHAPES = Object.freeze({
  ball: { sparks: [...around(76, circle, 1, 0, 0.1), ...around(64, circle, 0.64, 1, 0.42), ...middle(24, circle, 0.24)], fall: 0.45, tail: 3, apart: 0.032 },
  willow: { sparks: [...around(48, circle, 0.9, 0, 0.12), ...around(30, circle, 0.6, 1, 0.2), ...middle(16, circle, 0.25)], fall: 1.25, tail: 6, apart: 0.028 },
  heart: { sparks: [...around(84, heart, 1, 0, 0.02), ...around(44, heart, 0.62, 1, 0.02), ...middle(14, heart, 0.22)], fall: 0.22, tail: 1, apart: 0.02 },
  star: { sparks: [...around(100, star, 1, 0, 0.02), ...around(36, circle, 0.34, 1, 0.02), ...middle(12, circle, 0.14)], fall: 0.22, tail: 1, apart: 0.02 },
});

/** The shapes that only a feast has, for its special rockets (shared/themes/). */
export const FEAST_SHAPES = Object.freeze({
  blossom: {
    sparks: [...around(96, blossom, 1, 0, 0.02), ...around(40, blossom, 0.55, 1, 0.03), ...middle(20, circle, 0.2)],
    fall: 0.22, tail: 1, apart: 0.02,
  },
  pumpkin: { sparks: pumpkin, fall: 0.16, tail: 1, apart: 0.02 },
});

/** How far a burst reaches, as a part of the shorter side of the screen. */
export const SIZES = Object.freeze({ small: 0.15, middle: 0.2, large: 0.26 });

/**
 * The evening, rocket by rocket: one, then single ones, then pairs, then a bouquet while everybody looks up.
 * `at`: the tick at which it leaves. `rise`: seconds on its way up. `across`: 0 left to 1 right. `high`: 0 high
 * under the arc to 1 lower. `crackle`: it ends in small white twinkles.
 * @type {readonly { at: number, shape: 'ball'|'willow'|'heart'|'star', colours: (keyof typeof COLOURS)[], size: keyof typeof SIZES,
 *   across: number, high: number, rise?: number, crackle?: boolean }[]}
 */
export const PROGRAMME = Object.freeze([
  { at: 1100, rise: 2.4, shape: 'ball', colours: ['gold', 'orange'], size: 'middle', across: 0.5, high: 0.3 },
  { at: 1110, shape: 'ball', colours: ['rose', 'lilac'], size: 'large', across: 0.22, high: 0.2 },
  { at: 1118, shape: 'willow', colours: ['gold', 'orange'], size: 'large', across: 0.75, high: 0 },
  { at: 1126, shape: 'heart', colours: ['rose', 'white'], size: 'middle', across: 0.45, high: 0.4 },

  { at: 1134, shape: 'ball', colours: ['sky', 'white'], size: 'middle', across: 0.15, high: 0.6 },
  { at: 1135, shape: 'ball', colours: ['mint', 'gold'], size: 'large', across: 0.78, high: 0.2 },
  { at: 1143, shape: 'star', colours: ['gold', 'sky'], size: 'middle', across: 0.68, high: 0.5 },
  { at: 1144, shape: 'ball', colours: ['lilac', 'rose'], size: 'middle', across: 0.12, high: 0.1, crackle: true },
  { at: 1152, shape: 'willow', colours: ['gold', 'white'], size: 'middle', across: 0.25, high: 0.2 },
  { at: 1153, shape: 'ball', colours: ['orange', 'gold'], size: 'large', across: 0.72, high: 0.5, crackle: true },

  { at: 1170, rise: 1.6, shape: 'ball', colours: ['rose', 'white'], size: 'large', across: 0.18, high: 0.4 },
  { at: 1170.4, rise: 1.6, shape: 'ball', colours: ['sky', 'lilac'], size: 'large', across: 0.82, high: 0.3 },
  { at: 1171.2, rise: 1.7, shape: 'willow', colours: ['gold', 'orange'], size: 'large', across: 0.5, high: 0 },
  { at: 1172, rise: 1.3, shape: 'ball', colours: ['mint', 'white'], size: 'middle', across: 0.02, high: 0.9, crackle: true },
  { at: 1172.6, rise: 1.3, shape: 'ball', colours: ['orange', 'rose'], size: 'middle', across: 0.98, high: 0.8, crackle: true },
  { at: 1173.6, shape: 'heart', colours: ['rose', 'gold'], size: 'middle', across: 0.34, high: 0.7 },
  { at: 1174.4, shape: 'star', colours: ['gold', 'mint'], size: 'middle', across: 0.66, high: 0.7 },
]);
