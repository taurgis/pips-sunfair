/** @file The body of the giant turtle: four legs, a head and a shell with a roof. From the first pixel park (docs/reference/park/bake/). */
import { INK, at, ball, both, cone, cyl, donut, group, mesh, nub } from '../../kit/index.js';

const B = (c, r, col, x = {}) => ball(c, r, col, { seg: [16, 11], ...x });

const eye = (x, y, z, r = 0.05) => both((s) => nub([x * s, y, z], [r, r * 1.2, r * 0.6], INK));

/** A fresh one: its shapes and how it moves. `tick(time, happy, seconds)`. */
export function turtle() {
  const legs = both((s) => both((q) => at(mesh([nub([0, 0.1, 0], [0.2, 0.18, 0.24], '#7cc7a0')]), 0.62 * s, 0, 0.55 * q)));
  const head = at(
    mesh([
      B([0, 0.36, 0.28], [0.27, 0.25, 0.28], '#7cc7a0'),
      nub([0, 0.16, 0.05], [0.16, 0.15, 0.25], '#7cc7a0'),
      ...eye(0.13, 0.43, 0.5),
      donut(0.08, 0.014, INK, [0, 0.3, 0.55], [0, 0, Math.PI], Math.PI, 12),
    ]),
    0,
    0.12,
    0.85,
  );
  const shell = mesh([
    B([0, 0.4, 0], [0.95, 0.52, 1.0], '#3f9a7c'),
    donut(0.95, 0.09, '#ffe1a0', [0, 0.36, 0], [Math.PI / 2, 0, 0]),
    ...[0, 1, 2, 3, 4, 5].map((i) => nub([Math.sin(i * 1.047) * 0.55, 0.76, Math.cos(i * 1.047) * 0.55], [0.2, 0.09, 0.2], '#5fbf98')),
    cyl(0.06, 0.06, 0.9, '#ffd23e', [0, 1.25, 0], 8),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone(0.95, 0.32, i % 2 ? '#fff8ea' : '#ff8f7d', [0, 0, 0], 8).scale(0.001, 0.001, 0.001)),
    B([0, 1.72, 0], [0.75, 0.2, 0.75], '#ff8f7d'),
    nub([0, 1.94, 0], [0.08, 0.08, 0.08], '#ffd23e'),
  ]);
  const g = group(...legs, head, shell);
  const w = group(g);
  let a = 0;
  return {
    g: w,
    tick(c, k, dt) {
      a += dt * 0.55 * k;
      g.rotation.y = a;
      legs.forEach((l, i) => {
        l.position.y = Math.max(0, Math.sin(c * 3 + (i === 0 || i === 3 ? 0 : Math.PI))) * 0.12 * k;
      });
      head.rotation.x = k ? Math.sin(c * 1.4) * 0.08 : 0.35;
      shell.position.y = Math.abs(Math.sin(c * 3)) * 0.03 * k;
    },
  };
}
