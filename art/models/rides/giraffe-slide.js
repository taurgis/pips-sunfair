/** @file The giraffe slide. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { at, group, turns } from '../../kit/index.js';
import { giraffe } from '../giants/giraffe-body.js';
import { sitter, deck } from './parts.js';

const TAU = Math.PI * 2;

function build(full) {
  const m = giraffe();
  m.g.scale.setScalar(1.25);
  const [, head] = m.g.children;
  const kids = full ? [0, 1, 2].map((i) => sitter(i, 'slide')) : null;
  return {
    g: group(deck(3, 3, '#ffe9b8', '#e8b36a'), at(m.g, -0.25, 0.12, -0.2), ...(kids ?? [])),
    at(p) {
      head.rotation.y = Math.sin(p * TAU) * 0.3;
      kids?.forEach((v, i) => {
        const u = (((p + i) / 3) * 3) / 3;
        const z = Math.min(2.999, Math.min(1, u * 1.15) * 3),
          k = Math.floor(z),
          f = z - k;
        const P = [
          [0.32, 2.3, 0.62],
          [0.55, 1.75, 0.92],
          [0.85, 0.95, 1.08],
          [1.1, 0.25, 1.3],
        ];
        const q = [0, 1, 2].map((a) => (P[k][a] + (P[k + 1][a] - P[k][a]) * f) * 1.25);
        v.position.set(q[0] - 0.25, q[1] + 0.05, q[2] - 0.2);
        v.rotation.y = 0.6;
      });
    },
    kids,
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
  name: 'giraffe-slide',
  ride: { big: 6 },
  set: 'garden',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(12, running) },
};
