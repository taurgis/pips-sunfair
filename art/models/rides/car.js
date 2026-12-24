/** @file One car of the coaster, in three colours, 16 directions and three slopes. Frame `colour.direction.slope`. From the first pixel park. */
import { INK, ball, both, box, cone, group, mesh, nub, tube } from '../../kit/index.js';
import { sitter } from './parts.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

function car(i, pitch, turn) {
  const c = ['#5fc4ee', '#ffd23e', '#ff9dbb'][i % 3];
  const g = group(
    mesh([
      box(0.5, 0.26, 0.52, 0.1, c, [0, 0.16, 0]),
      box(0.54, 0.08, 0.5, 0.03, '#fff8ea', [0, 0.3, 0]),
      ...(i
        ? []
        : [
            big([0, 0.24, 0.32], [0.2, 0.17, 0.16], '#ff8f3e'),
            ...both((s) => cone(0.07, 0.15, '#ff8f3e', [0.13 * s, 0.42, 0.3], 8)),
            nub([0, 0.2, 0.47], [0.04, 0.03, 0.03], INK),
            ...both((s) => nub([0.08 * s, 0.3, 0.45], [0.025, 0.03, 0.02], INK)),
          ]),
    ]),
  );
  [-1, 1].forEach((s, k) => {
    const v = sitter(i + k);
    v.position.set(0.12 * s, 0.24, -0.04);
    g.add(v);
  });
  g.rotation.order = 'YXZ';
  g.rotation.set(-pitch * 0.55, turn * Math.PI * 2, 0);
  return group(g);
}

/** The front car as you see it from the seat: open, with a bar to hold on to. */
function openCar() {
  const c = '#5fc4ee',
    w = '#fff8ea';
  const rod = (path, r, colour) => tube({ path, steps: 10, ring: 8, radius: () => r, color: (t, th, out) => out.set(colour) });
  return group(
    mesh([
      box(0.5, 0.2, 0.52, 0.09, c, [0, 0.13, 0]),
      box(0.44, 0.02, 0.44, 0.01, '#2f7fae', [0, 0.235, 0]),
      ...both((s) => box(0.195, 0.07, 0.2, 0.03, '#ffe2a0', [0.108 * s, 0.255, -0.09])),
      ...both((s) => box(0.195, 0.13, 0.05, 0.025, '#ffcf70', [0.108 * s, 0.33, -0.19])),
      box(0.4, 0.03, 0.14, 0.012, '#256a96', [0, 0.24, 0.1]),
      ...both((s) => box(0.07, 0.13, 0.52, 0.03, w, [0.235 * s, 0.285, 0])),
      box(0.54, 0.13, 0.07, 0.03, w, [0, 0.285, 0.235]),
      box(0.54, 0.2, 0.07, 0.03, w, [0, 0.32, -0.235]),
      ...both((s) =>
        rod(
          [
            [0.2 * s, 0.3, 0.235],
            [0.2 * s, 0.385, 0.225],
          ],
          0.02,
          '#ffd23e',
        ),
      ),
      rod(
        [
          [-0.2, 0.385, 0.225],
          [0, 0.395, 0.22],
          [0.2, 0.385, 0.225],
        ],
        0.022,
        '#ff6a55',
      ),
      big([0, 0.2, 0.32], [0.2, 0.13, 0.16], c),
      ...both((s) => cone(0.055, 0.1, c, [0.13 * s, 0.345, 0.3], 8)),
      ...both((s) => cone(0.028, 0.055, w, [0.13 * s, 0.345, 0.285], 6)),
      nub([0, 0.12, 0.455], [0.04, 0.03, 0.03], INK),
      ...both((s) => nub([0.08 * s, 0.17, 0.465], [0.025, 0.03, 0.02], INK)),
    ]),
  );
}

const frames = {};
for (let c = 0; c < 3; c++) {
  for (const pitch of [-1, 0, 1]) {
    for (let d = 0; d < 16; d++) frames[`${c}.${d}.${pitch}`] = () => car(c, pitch, d / 16);
  }
}

export default {
  name: 'car',
  ride: { keep: 500 },
  set: 'coaster',
  sketch: true,
  outline: false,
  frames,
  // For the ride: the open car of the child, and the three cars, level and looking at +z. Riders sit on the seats of `<colour>.0.0`.
  shapes: { open: openCar, ...Object.fromEntries([0, 1, 2].map((c) => [`${c}`, () => car(c, 0, 0)])) },
};
