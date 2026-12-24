/** @file The station of the coaster. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { both, box, cyl, glowing, group, mesh, nub } from '../../kit/index.js';
import { deck } from './parts.js';

function build() {
  return {
    g: group(
      deck(4, 2, '#ffe9b8', '#ff8f7d'),
      mesh([
        ...both((s) => both((q) => cyl(0.06, 0.06, 1.3, '#fff3dc', [1.6 * s, 0.7, 0.75 * q], 8))),
        ...Array.from({ length: 10 }, (_, i) =>
          box(0.36, 0.09, 1.95, 0.03, i % 2 ? '#fff8ea' : '#ff6a55', [-1.62 + i * 0.36, 1.42 + (i % 2) * 0.01, 0]),
        ),
        ...both((s) => nub([1.8 * s, 1.6, 0.9], [0.12, 0.12, 0.12], glowing('#ffd23e'))),
      ]),
    ),
    at() {},
  };
}

export default {
  name: 'station',
  ride: { big: 6 },
  set: 'coaster',
  sketch: true,
  casts: true,
  frames: { e: () => build().g },
};
