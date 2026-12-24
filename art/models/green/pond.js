/** @file A small round pond with stones round it, lily pads, one water lily and reeds at the back. */
import { cyl, floor, footPoint, group, mesh, rod } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded } from './leaf.js';

function make() {
  const rnd = seeded(8);
  const water = floor(mesh([
    cyl(0.37, 0.37, 0.03, '#5fb7e8', [0, 0.015, 0], 24),
    cyl(0.26, 0.26, 0.032, '#5fc4ee', [0.04, 0.017, 0.03], 20),
    ...[[-0.16, 0.12, 0.1], [0.05, 0.2, 0.08], [0.17, -0.02, 0.07]].map(([x, z, r]) => cyl(r, r, 0.045, '#5fa84c', [x, 0.028, z], 9)),
  ]));
  const stones = Array.from({ length: 15 }, (_, i) => {
    const a = (i / 15) * TAU;
    return puff([Math.sin(a) * 0.385, 0.035, Math.cos(a) * 0.385], [0.085 + jitter(rnd, 0.015), 0.055, 0.075],
      ['#b9c2c6', '#d3dadd', '#aab6bd'][i % 3], [7, 5]);
  });
  const lily = [
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * TAU;
      return dot([-0.16 + Math.sin(a) * 0.04, 0.07, 0.12 + Math.cos(a) * 0.04], [0.022, 0.03, 0.045], '#ffd9e4', [-0.5, a, 0]);
    }),
    dot([-0.16, 0.085, 0.12], [0.022, 0.02, 0.022], '#ffd23e'),
  ];
  const reeds = [[-0.2, -0.24, 0.62], [-0.1, -0.29, 0.46], [-0.29, -0.14, 0.5], [-0.02, -0.25, 0.34]].flatMap(([x, z, tall], i) => [
    rod([[x, 0, z], [x - 0.01, tall * 0.6, z], [x - 0.03, tall, z]], 0.011, '#4d9a3f', 4),
    ...(i < 3 ? [puff([x - 0.03, tall - 0.05, z], [0.028, 0.08, 0.028], '#8a5a34', [7, 6])] : []),
    dot([x + 0.04, tall * 0.35, z + 0.02], [0.018, 0.14, 0.025], '#5fa84c', [0, 0, -0.35]),
  ]);
  return group(water, mesh([...stones, ...lily, ...reeds]), footPoint(0.26, 0.26));
}

export default {
  name: 'pond',
  set: 'common',
  frames: { e: make },
};
