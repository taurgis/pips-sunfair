/**
 * @file A peacock: a blue neck and breast, a crest of three pins with knobs, a white patch round each eye, long legs, and
 * the train of long feathers with an eye near each end. Each feather is a part of its own, from its root at [0, 0, 0] up
 * +y, so that the train can lie behind him, rise in one go and shiver. The bird looks to +z.
 */
import { INK, ball, nub, rod } from '../../kit/index.js';
import { eye, live, shape } from './form.js';

const BLUE = '#2f7cf2';
const DEEP = '#2457c9';
const GREEN = '#43c46c';
const DARK_GREEN = '#2c9a57';
const BRONZE = '#e0a53a';
const TEAL = '#27c0b4';
const NAVY = '#24308f';
const WING = '#a9805a';
const LEG = '#b9a58c';

const body = shape(
  ball([0, 0.175, -0.012], [0.072, 0.072, 0.115], BLUE),
  ball([0, 0.182, 0.062], [0.064, 0.072, 0.064], BLUE),
  ...[1, -1].flatMap((s) => [
    ball([0.066 * s, 0.185, -0.03], [0.018, 0.048, 0.082], WING),
    ...[-0.06, -0.025, 0.012].map((z) => nub([0.082 * s, 0.182, z], [0.006, 0.03, 0.008], INK)),
  ]),
  ball([0, 0.17, -0.115], [0.042, 0.035, 0.05], DARK_GREEN),
);

const leg = shape(
  rod([[0, 0.14, 0], [0, 0.008, 0]], 0.009, LEG, 5),
  ...[-0.5, 0, 0.5].map((x) => rod([[0, 0.008, 0], [x * 0.05, 0.006, 0.045]], 0.007, LEG, 4)),
);

/** The neck from its root, with the head on top of it. */
const head = shape(
  rod([[0, -0.015, -0.012], [0, 0.06, 0.028], [0, 0.13, 0.026]], 0.027, BLUE, 8),
  ball([0, 0.152, 0.038], [0.036, 0.034, 0.044], DEEP),
  ...[1, -1].flatMap((s) => [ball([0.032 * s, 0.155, 0.05], [0.008, 0.017, 0.026], '#ffffff'), ...eye([0.035 * s, 0.158, 0.054], 0.009)]),
  ball([0, 0.143, 0.086], [0.012, 0.01, 0.022], '#d9c9a6'),
  ...[-0.022, 0, 0.022].flatMap((x) => [
    rod([[x * 0.4, 0.178, 0.028], [x, 0.222, 0.022]], 0.0035, DEEP, 4),
    nub([x, 0.228, 0.022], [0.01, 0.01, 0.01], TEAL),
  ]),
);

/** A feather of the train, `long` tiles. The eye is as thick as it has to be to show from both sides. */
const feather = (long, blade) => shape(
  rod([[0, 0, 0], [0, long * 0.7, 0]], 0.006, '#8a8f4a', 4),
  ball([0, long * 0.62, 0], [0.04, long * 0.34, 0.008], blade),
  ball([0, long * 0.88, 0], [0.058, 0.07, 0.01], BRONZE),
  ball([0, long * 0.88, 0], [0.041, 0.051, 0.014], TEAL),
  ball([0, long * 0.865, 0], [0.023, 0.03, 0.018], NAVY),
);

/**
 * The train when it is down: the feathers lie on one another, from the root up +y, thick at the body and thin at the
 * end, with their eyes all over.
 */
const train = shape(
  ball([0, 0.13, 0], [0.062, 0.15, 0.042], DARK_GREEN),
  ball([0, 0.3, 0], [0.056, 0.17, 0.032], GREEN),
  ball([0, 0.47, 0], [0.046, 0.14, 0.022], DARK_GREEN),
  ...[[0.2, 0.052, 0.022], [0.31, -0.05, 0.02], [0.4, 0.042, 0.018], [0.5, -0.03, 0.015], [0.58, 0.012, 0.012]].flatMap(([y, x, z]) => [
    ...[1, -1].flatMap((s) => [
      ball([x * 0.3, y, z * s], [0.028, 0.034, 0.008], BRONZE),
      ball([x * 0.3, y, z * s * 1.15], [0.018, 0.022, 0.008], TEAL),
      ball([x * s, y - 0.02, 0], [0.012, 0.026, 0.018], BRONZE),
      ball([x * s * 1.12, y - 0.02, 0], [0.008, 0.015, 0.011], TEAL),
    ]),
  ]),
);

export default [
  live('secret-peacock', { e: body }, 500),
  live('secret-peacock-leg', { e: leg }, 200),
  live('secret-peacock-head', { e: head }, 600),
  live('secret-peacock-train', { e: train }, 700),
  live('secret-peacock-feather', { e: feather(0.55, GREEN), short: feather(0.41, DARK_GREEN) }, 200),
];
