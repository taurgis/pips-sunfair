/** @file A bench with its roof. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { both, box, cyl, group, mesh, striped } from '../../kit/index.js';

function make() {
  const thing = mesh([
    box(0.86, 0.07, 0.3, 0.03, '#c78d5c', [0, 0.3, 0.02]),
    box(0.86, 0.2, 0.06, 0.03, '#d9a373', [0, 0.52, -0.14]),
    ...both((s) => box(0.07, 0.3, 0.26, 0.02, '#5b7a8c', [0.33 * s, 0.15, 0])),
    cyl(0.03, 0.03, 1.3, '#c78d5c', [0.5, 0.65, -0.2], 8),
    ...striped(0.62, 0.26, 1.35, '#ffd23e', '#ffffff', 10).map((q) => q.translate(0.5, 0, -0.2)),
  ]);
  thing.scale.setScalar(1.12);
  return group(thing);
}

export default {
  name: 'bench',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
