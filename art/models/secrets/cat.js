/**
 * @file A ginger cat that sleeps on the roof of a stall. In parts, so that she can lie curled with her chin down, open
 * one eye, yawn with her whole mouth, arch her back and stretch with her front low and her behind high, all from the
 * same shapes, and nothing pops from one into another. Each looks to +z; the head turns on the neck.
 */
import { INK, ball, cone, nub, rod } from '../../kit/index.js';
import { live, shape } from './form.js';

const GINGER = '#f09a3e';
const STRIPE = '#b8652a';
const WHITE = '#fdf4e8';
const PINK = '#ff9fb4';
const EYE = '#9fd04a';
const MOUTH = '#a83a44';

const front = shape(
  ball([0, 0.062, 0], [0.064, 0.058, 0.08], GINGER),
  ball([0, 0.048, 0.044], [0.046, 0.042, 0.046], WHITE),
  ...[-0.022, 0.018].map((z) => ball([0, 0.114, z], [0.042, 0.012, 0.012], STRIPE)),
  ...[1, -1].map((s) => ball([0.03 * s, 0.013, 0.082], [0.022, 0.014, 0.03], WHITE)),
);

const back = shape(
  ball([0, 0.064, 0], [0.072, 0.064, 0.082], GINGER),
  ...[-0.034, 0.004, 0.038].map((z) => ball([0, 0.121, z], [0.048, 0.013, 0.012], STRIPE)),
  ...[1, -1].flatMap((s) => [
    ball([0.06 * s, 0.044, -0.012], [0.03, 0.042, 0.052], GINGER),
    ball([0.05 * s, 0.012, 0.048], [0.022, 0.013, 0.032], WHITE),
  ]),
);

/** From under the body to the roof: what shows when she stands. */
const leg = shape(rod([[0, 0.08, 0], [0, 0.012, 0]], 0.019, GINGER, 6), ball([0, 0.012, 0.008], [0.023, 0.013, 0.028], WHITE));

/** `eyes`: how each is, open or shut; `ears`: how far the left one is turned; `yawn`: her mouth wide open. */
const head = ({ left = false, right = false, twitch = 0, yawn = false }) => shape(
  ball([0, 0.026, 0.01], [0.058, 0.05, 0.05], GINGER),
  ball([0, 0.012, 0.05], [0.032, 0.022, 0.022], WHITE),
  ...[-0.02, 0, 0.02].map((x) => ball([x, 0.07, 0.026], [0.005, 0.014, 0.012], STRIPE)),
  ...[1, -1].flatMap((s) => {
    const turned = s > 0 ? twitch : 0;
    return [
      cone(0.026, 0.052, GINGER, [0, 0, 0], 6).rotateZ(-(0.3 + turned) * s).translate((0.037 + turned * 0.02) * s, 0.082 - turned * 0.02, 0.004),
      cone(0.013, 0.03, PINK, [0, 0, 0], 5).rotateZ(-(0.3 + turned) * s).translate((0.036 + turned * 0.02) * s, 0.079 - turned * 0.02, 0.019),
      ...((s > 0 ? left : right)
        ? [nub([0.026 * s, 0.035, 0.054], [0.013, 0.014, 0.006], EYE), nub([0.025 * s, 0.035, 0.06], [0.005, 0.012, 0.003], INK)]
        : [nub([0.026 * s, 0.032, 0.058], [0.016, 0.004, 0.004], INK)]),
    ];
  }),
  ...(yawn
    ? [ball([0, -0.002, 0.056], [0.022, 0.026, 0.018], MOUTH), ball([0, -0.014, 0.068], [0.012, 0.008, 0.008], PINK)]
    : []),
  nub([0, 0.022, 0.072], [0.009, 0.007, 0.006], PINK),
);

/** One piece of the tail, from its joint to +z. `tip`: the white end. */
const tail = (colour) => shape(ball([0, 0, 0.034], [0.019, 0.019, 0.044], colour));

export default [
  live('secret-cat-front', { e: front }, 400),
  live('secret-cat-back', { e: back }, 400),
  live('secret-cat-leg', { e: leg }, 200),
  live('secret-cat-head', {
    shut: head({}),
    peek: head({ left: true }),
    twitch: head({ left: true, twitch: 0.5 }),
    open: head({ left: true, right: true }),
    yawn: head({ yawn: true }),
  }, 700),
  live('secret-cat-tail', { e: tail(GINGER), tip: tail(WHITE) }, 200),
];
