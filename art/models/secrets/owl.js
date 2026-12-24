/**
 * @file The long-eared owl (ransuil) of an old tree: upright and slim, brown with dark streaks, an orange-buff disc
 * round its face, orange eyes, two tall tufts and feathered toes. It turns its head far round and blinks slowly, and
 * flies without a sound on broad round wings. It stands on y = 0 and looks to +z; its head turns on [0, 0.27, 0].
 */
import { INK, ball, cone, glowing, nub } from '../../kit/index.js';
import { live, shape } from './form.js';

const BROWN = '#96704a';
/** The wings are a tone away from the belly, so that they show. */
const DARK = '#54361f';
const BUFF = '#ecd3a6';
const DISC = '#f2d29a';
const RIM = '#fff1cf';
/** Her eyes shine in the evening, as the only thing about her. */
const IRIS = glowing('#ff9a1f');
const SHINE = glowing('#ffffff');
const TOE = '#c9a67a';

const body = shape(
  ball([0, 0.15, -0.006], [0.096, 0.145, 0.088], BROWN),
  ball([0, 0.135, 0.038], [0.074, 0.115, 0.06], BUFF),
  ...[[0, 0.19, 0.092], [0.034, 0.16, 0.088], [-0.034, 0.16, 0.088], [0, 0.125, 0.099], [0.032, 0.09, 0.087], [-0.032, 0.09, 0.087],
    [0, 0.058, 0.086]].map((at) => nub(at, [0.008, 0.022, 0.008], DARK)),
  ...[1, -1].flatMap((s) => [
    ball([0.09 * s, 0.14, -0.022], [0.034, 0.122, 0.066], DARK, { rot: [0.18, 0, 0.06 * s] }),
    ...[0.19, 0.13].map((y) => nub([0.12 * s, y, -0.012], [0.007, 0.014, 0.022], BUFF)),
  ]),
  ball([0, 0.035, -0.078], [0.05, 0.06, 0.022], DARK, { rot: [0.5, 0, 0] }),
  ...[1, -1].flatMap((s) => [-0.018, 0.018].map((x) => nub([0.042 * s + x, 0.008, 0.05], [0.013, 0.01, 0.024], TOE))),
);

/** `open`: the eyes, or the lids that come down over them. */
const head = (open) => shape(
  ball([0, 0.085, -0.014], [0.126, 0.104, 0.096], BROWN),
  ...[1, -1].flatMap((s) => [
    ball([0.06 * s, 0.084, 0.05], [0.07, 0.074, 0.036], DARK),
    ball([0.058 * s, 0.083, 0.064], [0.062, 0.066, 0.032], DISC),
    ball([0.056 * s, 0.09, 0.084], [0.048, 0.049, 0.018], RIM),
    ...(open
      ? [
        nub([0.056 * s, 0.09, 0.096], [0.038, 0.039, 0.012], IRIS),
        nub([0.053 * s, 0.089, 0.109], [0.017, 0.019, 0.005], INK),
        nub([0.064 * s, 0.103, 0.112], [0.008, 0.008, 0.004], SHINE),
      ]
      : [nub([0.056 * s, 0.09, 0.096], [0.038, 0.037, 0.012], BUFF), nub([0.056 * s, 0.083, 0.11], [0.033, 0.005, 0.005], INK)]),
    cone(0.03, 0.13, DARK, [0, 0, 0], 6).rotateZ(-0.46 * s).translate(0.094 * s, 0.214, -0.006),
    cone(0.015, 0.07, DISC, [0, 0, 0], 5).rotateZ(-0.46 * s).translate(0.088 * s, 0.2, 0.014),
  ]),
  ball([0, 0.072, 0.104], [0.012, 0.042, 0.012], BUFF),
  ball([0, 0.048, 0.106], [0.016, 0.028, 0.016], INK),
);

/** A spread wing from its shoulder at [0, 0, 0] to the side `s`: broad and round, barred, with fingers at its end. */
const wing = (s) => shape(
  ball([0.075 * s, 0, 0.004], [0.085, 0.015, 0.075], BROWN),
  ball([0.17 * s, 0, -0.004], [0.085, 0.011, 0.066], BROWN),
  ball([0.125 * s, 0.012, -0.012], [0.018, 0.006, 0.062], DARK),
  ball([0.195 * s, 0.01, -0.016], [0.018, 0.005, 0.055], DARK),
  ...[0, 1, 2, 3].map((n) => ball([0.243 * s + 0.006 * n * s, 0, 0.038 - 0.028 * n], [0.048, 0.007, 0.012], n % 2 ? DARK : BROWN,
    { rot: [0, (0.1 + 0.17 * n) * s, 0] })),
  ball([0.09 * s, -0.004, -0.052], [0.085, 0.008, 0.034], BUFF),
);

export default [
  live('secret-owl', { e: body }, 700),
  live('secret-owl-head', { e: head(true), shut: head(false) }, 1000),
  live('secret-owl-wing', { l: wing(-1), r: wing(1) }, 500),
];
