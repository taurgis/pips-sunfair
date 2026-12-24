/**
 * @file The wheels of the park train. An axle with its two wheels is one part that turns as far as the train goes;
 * its middle is the middle of the model. Spokes show that it turns. `train-rod` joins the pins of the two big wheels
 * of a side and goes round with them.
 */
import { group, mesh, role } from '../../kit/index.js';
import { TRAIN } from '../../../src/render/trains/numbers.js';
import { block, faces, live, outward } from './form.js';

const NAVY = '#3d5a80';
const CREAM = '#fff8ea';
const BRASS = role('trim');
const IRON = '#5b7a8c';

/** A flat ring of `n` corners across x, seen from the side `s`. */
const face = (colour, x, r, n, s) => {
  const corners = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [x, Math.cos(a) * r, Math.sin(a) * r];
  });
  return faces(colour, s > 0 ? corners : corners.reverse());
};

/** One wheel at x = `s` times the gauge: a tyre, its two faces, a pale plate with two crossing spokes and a hub. */
function wheel(s, r, n) {
  const x = s * TRAIN.gauge;
  const half = 0.024;
  const at = (dx, i) => {
    const a = (i / n) * Math.PI * 2;
    return [x + dx, Math.cos(a) * r, Math.sin(a) * r];
  };
  const spoke = (turn) => {
    const [c, q] = [Math.cos(turn), Math.sin(turn)];
    const [long, wide] = [r * 0.74, r * 0.12];
    const corners = [[long, wide], [-long, wide], [-long, -wide], [long, -wide]].map(([u, v]) => [x + s * (half + 0.006), u * c - v * q, u * q + v * c]);
    return outward(NAVY, [0, 0, 0], corners);
  };
  return [
    outward(NAVY, [x, 0, 0], ...Array.from({ length: n }, (_, i) => [at(-half, i), at(-half, i + 1), at(half, i + 1), at(half, i)])),
    face(NAVY, x + s * half, r, n, s),
    face(CREAM, x + s * (half + 0.003), r * 0.76, n, s),
    spoke(0),
    spoke(Math.PI / 2),
    face(BRASS, x + s * (half + 0.009), r * 0.27, 4, s),
  ];
}

/** `bar`: the axle between the wheels, which only the big ones show; the small ones are hidden by what stands on them. */
const axle = (r, n, bar) => () => group(mesh([
  ...wheel(1, r, n),
  ...wheel(-1, r, n),
  ...(bar ? [block(IRON, [0, 0, 0], [TRAIN.gauge * 2, 0.035, 0.035], true)] : []),
]));

/** From pin to pin: as long as the two big axles are apart, about its own middle. */
const rod = () => {
  const [ahead, back] = TRAIN.engine.big;
  return group(mesh([
    block(IRON, [0, 0, 0], [0.022, 0.045, ahead - back + 0.08], true),
  ]));
};

export default [
  live('train-axle', { e: axle(TRAIN.wheel.small, 6, false) }),
  live('train-axle-big', { e: axle(TRAIN.wheel.big, 8, true) }),
  live('train-rod', { e: rod }),
];
