/**
 * @file A red squirrel, small and on four legs: tufted ears, a pale belly, and a tail as big as itself, in three parts
 * from its root up +y, so that it can curl over its back, stream behind and flutter. It looks to +z.
 */
import { INK, ball, nub, rod } from '../../kit/index.js';
import { eye, live, shape } from './form.js';

const RED = '#d2662b';
const DEEP = '#a84a1d';
const BELLY = '#f7e2c2';
const NUT = '#8b5a2b';

const paw = (x, y, z) => ball([x, y, z], [0.014, 0.012, 0.022], DEEP);

/** Sitting up, a nut in its front paws. */
const sit = shape(
  ball([0, 0.062, -0.012], [0.058, 0.062, 0.068], RED),
  ball([0, 0.118, 0.012], [0.042, 0.055, 0.044], RED),
  ball([0, 0.108, 0.036], [0.028, 0.048, 0.028], BELLY),
  ...[1, -1].flatMap((s) => [
    ball([0.044 * s, 0.05, 0.004], [0.028, 0.038, 0.044], DEEP),
    paw(0.042 * s, 0.012, 0.04),
    rod([[0.034 * s, 0.13, 0.026], [0.012 * s, 0.11, 0.072]], 0.012, RED, 5),
  ]),
  ball([0, 0.11, 0.08], [0.02, 0.022, 0.02], NUT),
);

/** On all fours, `reach` how far its legs are stretched, front and back: 0 standing, 1 in a leap. */
const four = (reach) => shape(
  ball([0, 0.075 + reach * 0.01, 0], [0.048, 0.048 - reach * 0.006, 0.1 + reach * 0.015], RED),
  ball([0, 0.062 + reach * 0.01, 0.01], [0.036, 0.034, 0.078], BELLY),
  ...[1, -1].flatMap((s) => [
    rod([[0.03 * s, 0.072, 0.062], [0.036 * s, 0.01 + reach * 0.052, 0.074 + reach * 0.09]], 0.013, RED, 5),
    paw(0.036 * s, 0.012 + reach * 0.052, 0.085 + reach * 0.09),
    ball([0.036 * s, 0.07, -0.062], [0.026, 0.034, 0.044], DEEP),
    rod([[0.036 * s, 0.062, -0.064], [0.04 * s, 0.01 + reach * 0.05, -0.055 - reach * 0.11]], 0.015, DEEP, 5),
    paw(0.04 * s, 0.012 + reach * 0.05, -0.045 - reach * 0.125),
  ]),
);

const head = shape(
  ball([0, 0, 0], [0.046, 0.043, 0.047], RED),
  ball([0, -0.012, 0.038], [0.022, 0.019, 0.026], BELLY),
  nub([0, -0.006, 0.065], [0.008, 0.007, 0.006], INK),
  ...[1, -1].flatMap((s) => [
    ...eye([0.033 * s, 0.01, 0.028], 0.01),
    ball([0.028 * s, 0.047, -0.008], [0.013, 0.026, 0.009], RED),
    rod([[0.03 * s, 0.066, -0.009], [0.036 * s, 0.094, -0.01]], 0.006, DEEP, 4),
  ]),
);

/** One length of its tail, up +y from its root. */
const tail = (wide, colour) => shape(ball([0, 0.052, 0], [wide, 0.068, wide * 0.85], colour));

export default [
  live('secret-squirrel', { sit, stand: four(0), leap: four(1) }, 500),
  live('secret-squirrel-head', { e: head }, 500),
  live('secret-squirrel-tail', { e: tail(0.042, RED), tip: tail(0.052, '#e27b34') }, 160),
];
