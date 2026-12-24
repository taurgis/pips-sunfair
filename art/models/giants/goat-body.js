/** @file The body of the giant goat with grass on its back. From the first pixel park (docs/reference/park/bake/). */
import { INK, at, ball, both, box, cyl, group, mesh, nub, tube } from '../../kit/index.js';

const B = (c, r, col, x = {}) => ball(c, r, col, { seg: [16, 11], ...x });
const solid = (h) => (t, th, out) => out.set(h);

const eye = (x, y, z, r = 0.05) => both((s) => nub([x * s, y, z], [r, r * 1.2, r * 0.6], INK));

/** A fresh one: its shapes and how it moves. `tick(time, happy, seconds)`. */
export function goat() {
  const c = '#fffaf0';
  const head = at(
    mesh([
      B([0, 0, 0], [0.27, 0.28, 0.3], c),
      nub([0, -0.1, 0.24], [0.17, 0.14, 0.15], '#ffd9c9'),
      ...eye(0.14, 0.07, 0.25),
      ...both((s) =>
        tube({
          path: [
            [0.1 * s, 0.22, 0],
            [0.16 * s, 0.45, -0.06],
            [0.24 * s, 0.52, -0.24],
          ],
          steps: 6,
          ring: 7,
          radius: (t) => 0.06 - t * 0.04,
          color: solid('#c9a26a'),
        }),
      ),
      ...both((s) => nub([0.32 * s, 0.04, -0.02], [0.14, 0.05, 0.07], c)),
      nub([0, -0.3, 0.2], [0.07, 0.14, 0.06], '#e9dcc3'),
    ]),
    0,
    1.0,
    0.62,
  );
  const body = mesh([
    B([0, 0.7, -0.05], [0.42, 0.38, 0.62], c),
    ...both((s) => both((q) => cyl(0.08, 0.09, 0.45, c, [0.22 * s, 0.22, -0.05 + 0.36 * q], 9))),
    nub([0, 0.95, -0.65], [0.08, 0.13, 0.08], c),
    box(0.7, 0.3, 0.3, 0.05, '#6cc35a', [0, 1.05, -0.12]),
  ]);
  return {
    g: group(body, head),
    tick(t, k) {
      head.rotation.x = k ? 0.35 + Math.sin(t * 1.6) * 0.45 : 0.1;
      head.rotation.y = Math.sin(t * 0.9) * 0.25;
    },
  };
}
