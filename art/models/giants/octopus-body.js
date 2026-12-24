/** @file The body of the giant octopus: six arms with a seat at the end of each. From the first pixel park (docs/reference/park/bake/). */
import { INK, ball, both, cyl, donut, group, mesh, nub, tube } from '../../kit/index.js';

const B = (c, r, col, x = {}) => ball(c, r, col, { seg: [16, 11], ...x });
const solid = (h) => (t, th, out) => out.set(h);
const TAU = Math.PI * 2;

const eye = (x, y, z, r = 0.05) => both((s) => nub([x * s, y, z], [r, r * 1.2, r * 0.6], INK));

/** A fresh one: its shapes and how it moves. `tick(time, happy, seconds)`. */
export function octopus() {
  const c = '#c79bf0';
  const arms = Array.from({ length: 6 }, (_, i) => {
    const m = mesh([
      tube({
        path: [
          [0, 0.75, 0.3],
          [0, 1.0, 0.75],
          [0, 0.75, 1.15],
          [0, 0.55, 1.2],
        ],
        steps: 12,
        ring: 8,
        radius: (t) => 0.17 - t * 0.09,
        color: solid(c),
      }),
      cyl(0.25, 0.16, 0.2, ['#ff8f7d', '#ffd23e', '#5fc4ee'][i % 3], [0, 0.5, 1.25], 14),
    ]);
    m.rotation.y = (i * TAU) / 6;
    return m;
  });
  const head = mesh([
    B([0, 1.15, 0], [0.55, 0.62, 0.52], c),
    cyl(0.4, 0.55, 0.6, c, [0, 0.55, 0], 18),
    ...eye(0.2, 1.15, 0.48, 0.07),
    donut(0.1, 0.02, INK, [0, 0.98, 0.5], [0, 0, Math.PI], Math.PI, 14),
    cyl(0.75, 0.85, 0.12, '#6fd0f0', [0, 0.06, 0], 24),
  ]);
  const spin = group(...arms);
  let a = 0;
  const up = (i, t) => Math.sin(t * 1.9 + i * 1.05) * 0.2;
  return {
    g: group(head, spin),
    tick(t, k, dt) {
      a += dt * 0.8 * k;
      spin.rotation.y = a;
      arms.forEach((m, i) => {
        m.rotation.x = -up(i, t) * k + (k ? 0 : 0.08);
      });
      head.scale.y = 1 + Math.sin(t * 1.9) * 0.025;
    },
  };
}
