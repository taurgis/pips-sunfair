/** @file The flower with a face, a wonder of the island. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { INK, ball, both, donut, group, mesh, nub, rod } from '../../kit/index.js';

/** Turned towards the child, who looks from the south. */
const face = Math.PI / 4;

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });
const TAU = Math.PI * 2;

function make() {
  const thing = mesh(
    [
      rod(
        [
          [0, 0, 0],
          [0.25, 1.4, 0],
          [0, 2.7, 0],
        ],
        0.13,
        '#4d9a3f',
        12,
      ),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * TAU;
        return ball(
          [Math.sin(a) * 0.75, 2.8 + Math.cos(a) * 0.7, Math.abs(Math.cos(a)) * 0.05],
          [0.33, 0.5, 0.12],
          i % 2 ? '#ff8fae' : '#ffb9cb',
          { seg: [12, 9], rot: [0, 0, -a] },
        );
      }),
      big([0, 2.8, 0.12], [0.45, 0.45, 0.2], '#ffd23e'),
      ...both((s) => nub([0.15 * s, 2.86, 0.3], [0.045, 0.07, 0.03], INK)),
      donut(0.13, 0.025, INK, [0, 2.75, 0.31], [0, 0, Math.PI], Math.PI, 12),
      ...both((s) => big([0.55 * s, 1.1 + s * 0.2, 0], [0.55, 0.1, 0.24], '#6cc35a')),
      ...both((s) => nub([0.9 * s, 0.3, 0.3], [0.32, 0.26, 0.28], '#6cc35a')),
    ].map((g) => g.rotateY(face)),
  );
  thing.scale.setScalar(1.3);
  return group(thing);
}

export default {
  name: 'bigflower',
  ride: { big: 6 },
  set: 'common',
  sketch: true,
  casts: true,
  frames: { e: make },
};
