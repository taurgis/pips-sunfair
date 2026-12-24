/** @file The swan pond. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { INK, ball, both, floor, group, mesh, nub, rod, tube, turns } from '../../kit/index.js';
import { sitter } from './parts.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });
const solid = (colour) => (t, th, out) => out.set(colour);
const TAU = Math.PI * 2;

function build(full) {
  const water = floor(mesh([big([0, 0.02, 0], [2.4, 0.14, 1.9], '#d9c79a'), big([0, 0.08, 0], [2.2, 0.1, 1.7], '#5fc4ee')]));
  const pond = mesh([
    ...[
      [-1.9, 1.1],
      [1.9, -1.0],
      [2.0, 0.9],
      [-1.7, -1.2],
    ].flatMap(([x, z]) => [
      nub([x, 0.2, z], [0.16, 0.14, 0.14], '#aab6bd'),
      rod(
        [
          [x + 0.2, 0.1, z],
          [x + 0.22, 0.6, z],
        ],
        0.02,
        '#4d9a3f',
        4,
      ),
      nub([x + 0.22, 0.62, z], [0.04, 0.12, 0.04], '#8a5a34'),
    ]),
    ...[
      [0.3, -0.3],
      [-0.6, 0.35],
    ].map(([x, z]) => nub([x, 0.17, z], [0.2, 0.02, 0.2], '#6cc35a')),
    nub([0.35, 0.22, -0.3], [0.08, 0.07, 0.08], '#ff9dbb'),
  ]);
  const swan = (i) =>
    mesh([
      big([0, 0.28, 0], [0.33, 0.24, 0.45], i % 2 ? '#ffffff' : '#ffb9cb'),
      tube({
        path: [
          [0, 0.36, 0.34],
          [0, 0.72, 0.52],
          [0, 0.95, 0.4],
          [0, 0.98, 0.56],
        ],
        steps: 10,
        ring: 8,
        radius: () => 0.075,
        color: solid(i % 2 ? '#ffffff' : '#ffb9cb'),
      }),
      nub([0, 0.98, 0.66], [0.05, 0.04, 0.1], '#ff9c3a'),
      ...both((s) => nub([0.26 * s, 0.38, -0.08], [0.09, 0.16, 0.3], i % 2 ? '#e9f1f5' : '#ff9dbb')),
      ...both((s) => nub([0.07 * s, 1.0, 0.56], [0.02, 0.025, 0.02], INK)),
    ]);
  const boats = [0, 1, 2, 3].map((i) => {
    const b = swan(i);
    if (full) {
      const v = sitter(i % 3);
      v.position.set(0, 0.42, -0.05);
      b.add(v);
    }
    return b;
  });
  return {
    g: group(water, pond, ...boats),
    at(p) {
      boats.forEach((b, i) => {
        const a = ((i + p * 2) * TAU) / 4;
        b.position.set(Math.sin(a) * 1.4, 0.06, Math.cos(a) * 1.0);
        b.rotation.y = Math.atan2(Math.cos(a) * 1.4, -Math.sin(a) * 1.0);
      });
    },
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
  name: 'swan-pond',
  ride: { big: 6 },
  set: 'garden',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(16, running) },
};
