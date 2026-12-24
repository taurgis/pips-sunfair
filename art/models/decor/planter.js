/** @file A wooden tub full of flowers, to stand beside a path. Its flowers take the park's blossom colour. */
import { box, group, mesh, role } from '../../kit/index.js';
import { TAU, dot, jitter, puff, seeded, sprigs } from '../green/leaf.js';

function make() {
  const rnd = seeded(6);
  return group(
    mesh([
      box(0.56, 0.24, 0.56, 0.035, '#c78d5c', [0, 0.14, 0]),
      box(0.62, 0.055, 0.62, 0.02, '#d9a373', [0, 0.275, 0]),
      box(0.57, 0.035, 0.57, 0.01, '#8f5a34', [0, 0.1, 0]),
      puff([0, 0.33, 0], [0.25, 0.13, 0.25], role('leaf'), [12, 7]),
      ...sprigs([0, 0.32, 0], [0.28, 0.15, 0.28], 16, 0.055, rnd, (h) => role('leaf', h > 0.38 ? 'light' : 'dark')),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = i * 2.39996;
        const far = 0.24 * Math.sqrt((i + 0.5) / 9);
        const at = [Math.sin(a) * far, 0.52 - far * 0.45 + jitter(rnd, 0.03), Math.cos(a) * far];
        return [
          ...[0, 1, 2, 3].map((k) => dot([at[0] + Math.sin((k * TAU) / 4) * 0.036, at[1], at[2] + Math.cos((k * TAU) / 4) * 0.036],
            [0.04, 0.026, 0.04], role('bloom', i % 3 ? 'base' : 'light'))),
          dot([at[0], at[1] + 0.015, at[2]], [0.022, 0.018, 0.022], '#ffd23e'),
        ];
      }).flat(),
    ]),
  );
}

export default {
  name: 'planter',
  set: 'common',
  frames: { e: make },
};
