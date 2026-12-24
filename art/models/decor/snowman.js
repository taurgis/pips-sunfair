/** @file A snowman. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { INK, ball, both, cone, donut, mesh, nub } from '../../kit/index.js';

/** Turned towards the child, who looks from the south. */
const face = Math.PI / 4;

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });
const TAU = Math.PI * 2;

const make = () =>
  mesh(
    [
      big([0, 0.28, 0], [0.32, 0.3, 0.32], '#ffffff'),
      big([0, 0.72, 0], [0.22, 0.21, 0.22], '#ffffff'),
      cone(0.05, 0.2, '#ff9c3a', [0, 0, 0], 7)
        .rotateX(Math.PI / 2)
        .translate(0, 0.72, 0.28),
      ...both((s) => nub([0.08 * s, 0.79, 0.19], [0.025, 0.03, 0.02], INK)),
      donut(0.19, 0.05, '#ff6a55', [0, 0.55, 0], [Math.PI / 2, 0, 0], TAU, 16),
    ].map((g) => g.rotateY(face)),
  );

export default {
  name: 'snowman',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
