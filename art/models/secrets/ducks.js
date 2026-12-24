/**
 * @file A mallard and her ducklings. Real ones are not the plain yellow of a toy, nor of the duck who visits the park:
 * a duckling is dark brown on top with a yellow face, belly and spots on its back and a line through its eye; its
 * mother is mottled brown with a blue patch on the wing and an orange bill with a dark saddle. Both lie level on short
 * legs and waddle. Each looks to +z and stands on its own feet, which are parts of their own; heads turn on the neck.
 */
import { ball, nub, rod } from '../../kit/index.js';
import { eye, live, shape } from './form.js';

const DOWN = '#6e4f2e';
const YELLOW = '#ffd966';
const BILL = '#c8722c';
const WEB = '#f08a2e';

const HEN = '#a07a52';
const HEN_DARK = '#6b4a30';
const HEN_PALE = '#d9b988';
const BLUE = '#4a62c8';

/** A leg with a webbed foot, its hip at [0, high, 0]. */
const foot = (high, wide) => shape(
  rod([[0, high, -0.004], [0, 0.006, 0]], wide * 0.32, WEB, 6),
  ball([0, 0.006, wide * 0.8], [wide, 0.006, wide * 1.3], WEB),
);

const duckling = shape(
  ball([0, 0.082, -0.022], [0.05, 0.042, 0.07], DOWN),
  ball([0, 0.069, 0.01], [0.056, 0.046, 0.072], YELLOW),
  ...[1, -1].map((s) => nub([0.034 * s, 0.108, -0.042], [0.018, 0.015, 0.022], YELLOW)),
  ...[1, -1].map((s) => nub([0.053 * s, 0.085, -0.006], [0.01, 0.022, 0.032], DOWN)),
  ball([0, 0.1, -0.086], [0.022, 0.018, 0.03], DOWN, { rot: [0.6, 0, 0] }),
);

/** About the neck: [0, 0, 0] sits on the body. */
const ducklingHead = shape(
  ball([0, 0.036, 0.008], [0.047, 0.043, 0.046], YELLOW),
  ball([0, 0.068, -0.006], [0.03, 0.017, 0.036], DOWN),
  ...[1, -1].flatMap((s) => [
    ball([0.041 * s, 0.042, 0.008], [0.009, 0.007, 0.036], DOWN),
    ...eye([0.038 * s, 0.043, 0.034], 0.0115),
  ]),
  ball([0, 0.026, 0.06], [0.022, 0.009, 0.025], BILL),
);

const hen = shape(
  ball([0, 0.135, -0.025], [0.092, 0.08, 0.155], HEN),
  ball([0, 0.118, 0.062], [0.078, 0.07, 0.078], HEN_PALE),
  ...[[0, 0.21, 0.02], [0.045, 0.197, -0.035], [-0.045, 0.197, -0.035], [0, 0.208, -0.08], [0.06, 0.15, 0.07], [-0.06, 0.15, 0.07]]
    .map((at) => nub(at, [0.022, 0.012, 0.03], HEN_DARK)),
  ...[1, -1].flatMap((s) => [
    ball([0.079 * s, 0.147, -0.045], [0.026, 0.047, 0.108], HEN_DARK),
    ball([0.1 * s, 0.135, -0.072], [0.01, 0.018, 0.045], BLUE),
    ball([0.1 * s, 0.135, -0.118], [0.009, 0.018, 0.008], '#ffffff'),
  ]),
  ball([0, 0.172, -0.178], [0.05, 0.022, 0.058], HEN_PALE, { rot: [0.45, 0, 0] }),
);

const henHead = shape(
  rod([[0, -0.01, -0.01], [0, 0.04, 0.02], [0, 0.082, 0.036]], 0.033, HEN, 8),
  ball([0, 0.092, 0.046], [0.05, 0.047, 0.06], HEN_PALE),
  ball([0, 0.122, 0.036], [0.038, 0.022, 0.052], HEN_DARK),
  ...[1, -1].flatMap((s) => [
    ball([0.043 * s, 0.097, 0.045], [0.01, 0.009, 0.046], HEN_DARK),
    ...eye([0.042 * s, 0.101, 0.072], 0.012),
  ]),
  ball([0, 0.079, 0.114], [0.028, 0.012, 0.045], WEB),
  ball([0, 0.088, 0.11], [0.016, 0.007, 0.024], HEN_DARK),
);

export default [
  live('secret-duckling', { e: duckling }, 500),
  live('secret-duckling-head', { e: ducklingHead }, 500),
  live('secret-duckling-foot', { e: foot(0.042, 0.017) }, 200),
  live('secret-mallard', { e: hen }, 700),
  live('secret-mallard-head', { e: henHead }, 600),
  live('secret-mallard-foot', { e: foot(0.08, 0.027) }, 200),
];
