/** @file One car of the coaster, in three colours, 16 directions and three slopes. Frame `colour.direction.slope`. From the first pixel park. */
import { INK, ball, both, box, cone, group, mesh, nub } from '../../kit/index.js';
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

const frames = {};
for (let c = 0; c < 3; c++) {
  for (const pitch of [-1, 0, 1]) {
    for (let d = 0; d < 16; d++) frames[`${c}.${d}.${pitch}`] = () => car(c, pitch, d / 16);
  }
}

export default {
  name: 'car',
  set: 'coaster',
  sketch: true,
  outline: false,
  frames,
};
