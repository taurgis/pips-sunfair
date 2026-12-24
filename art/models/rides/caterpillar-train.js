/** @file The caterpillar train on its oval of rails. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { INK, ball, both, box, cyl, group, mesh, nub, rod, tube, turns } from '../../kit/index.js';
import { sitter } from './parts.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });
const solid = (colour) => (t, th, out) => out.set(colour);
const TAU = Math.PI * 2;

function build(full) {
  const P = (t) => {
    const a = t * TAU;
    return [Math.sin(a) * 2.0, Math.cos(a) * 1.05];
  };
  const rail = mesh([
    ...Array.from({ length: 30 }, (_, i) => {
      const [x, z] = P(i / 30),
        [u, v] = P((i + 0.1) / 30);
      return box(0.42, 0.05, 0.1, 0.02, '#c98f5a', [0, 0, 0])
        .rotateY(Math.atan2(u - x, v - z))
        .translate(x, 0.05, z);
    }),
    ...[0.93, 1.07].map((k) =>
      tube({
        path: Array.from({ length: 33 }, (_, i) => {
          const [x, z] = P(i / 32);
          return [x * k, 0.1, z * k];
        }),
        steps: 64,
        ring: 5,
        radius: () => 0.03,
        color: solid('#9fb0ba'),
      }),
    ),
    big([0, 0.1, 0], [0.9, 0.12, 0.45], '#8bd36f'),
    ...[
      [-0.4, 0],
      [0.35, 0.1],
      [0, -0.15],
    ].flatMap(([x, z], i) => [
      cyl(0.05, 0.07, 0.35, '#fff3dc', [x, 0.3, z], 8),
      big([x, 0.52, z], [0.24, 0.16, 0.24], ['#ff6a55', '#ffb52e', '#c79bf0'][i]),
      nub([x + 0.08, 0.62, z + 0.1], [0.05, 0.03, 0.05], '#ffffff'),
    ]),
  ]);
  const cars = [0, 1, 2, 3, 4].map((i) => {
    const c = i
      ? mesh([
          big([0, 0.34, 0], [0.27, 0.24, 0.3], i % 2 ? '#8bd36f' : '#c4e86f'),
          ...both((s) => nub([0.18 * s, 0.13, 0.05], [0.06, 0.08, 0.12], '#ff8f2e')),
        ])
      : mesh([
          big([0, 0.42, 0], [0.33, 0.33, 0.33], '#6cc35a'),
          ...both((s) => nub([0.13 * s, 0.52, 0.28], [0.07, 0.09, 0.05], '#ffffff')),
          ...both((s) => nub([0.13 * s, 0.52, 0.32], [0.035, 0.05, 0.03], INK)),
          ...both((s) =>
            rod(
              [
                [0.1 * s, 0.7, 0.05],
                [0.18 * s, 0.98, 0.1],
              ],
              0.025,
              '#4d9a3f',
              4,
            ),
          ),
          ...both((s) => nub([0.19 * s, 1.0, 0.1], [0.06, 0.06, 0.06], '#ff6a55')),
          nub([0, 0.34, 0.33], [0.1, 0.03, 0.02], '#ff7a96'),
        ]);
    if (full && i) {
      const v = sitter(i % 3);
      v.position.y = 0.48;
      c.add(v);
    }
    return c;
  });
  return {
    g: group(rail, ...cars),
    at(p) {
      cars.forEach((c, i) => {
        const t = p - i * 0.062;
        const [x, z] = P(t),
          [u, v] = P(t + 0.01);
        c.position.set(x, 0.05, z);
        c.rotation.y = Math.atan2(u - x, v - z);
      });
    },
  };
}

/** One picture of the running ride, p from 0 to 1. */
function running(p) {
  ride ??= build(true);
  ride.at(p);
  return ride.g;
}
let ride;

function still() {
  const empty = build(false);
  empty.at(0);
  return empty.g;
}

export default {
  name: 'caterpillar-train',
  ride: { big: 6 },
  set: 'meadow',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(18, running) },
};
