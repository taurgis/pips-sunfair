/** @file The sunflower wheel with eight gondolas. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { at, ball, both, cone, cyl, donut, group, mesh, nub, rod, turns } from '../../kit/index.js';
import { seated, deck } from './parts.js';

const TAU = Math.PI * 2;

function build(full) {
  const R = 1.75,
    Y = 2.25;
  const hub = mesh([
    nub([0, 0, 0.06], [0.62, 0.62, 0.2], '#8a5a34'),
    nub([0, 0, 0.16], [0.42, 0.42, 0.16], '#a8744d'),
    ...Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * TAU;
      return ball([Math.sin(a) * 1.02, Math.cos(a) * 1.02, 0], [0.2, 0.52, 0.05], i % 2 ? '#ffd23e' : '#ffb52e', {
        seg: [9, 7],
        rot: [0, 0, -a],
      });
    }),
    donut(R, 0.05, '#5fa84c', [0, 0, 0], [0, 0, 0], TAU, 48),
  ]);
  const legs = mesh([
    ...both((s) =>
      rod(
        [
          [0.95 * s, 0, -0.5],
          [0.5 * s, 1.1, -0.42],
          [0, Y, -0.26],
        ],
        0.09,
        '#5fa84c',
      ),
    ),
    ...both((s) =>
      rod(
        [
          [0.95 * s, 0, 0.6],
          [0.5 * s, 1.1, 0.5],
          [0, Y, 0.3],
        ],
        0.09,
        '#6cc35a',
      ),
    ),
    ...both((s) => nub([0.9 * s, 0.75, 0.55], [0.34, 0.07, 0.17], '#8bd36f')),
  ]);
  const n = 8;
  const cup = (i) =>
    mesh([
      cyl(0.3, 0.19, 0.26, ['#ff8f7d', '#5fc4ee'][i % 2], [0, 0, 0], 16),
      donut(0.3, 0.035, '#fff8ea', [0, 0.13, 0], [Math.PI / 2, 0, 0], TAU, 18),
      cone(0.36, 0.2, ['#ff6a55', '#2f7de0'][i % 2], [0, 0.72, 0], 14),
      ...both((s) => cyl(0.018, 0.018, 0.55, '#fff8ea', [0.27 * s, 0.38, 0], 5)),
    ]);
  hub.position.y = Y;
  const cups = Array.from({ length: n }, (_, i) => cup(i));
  const pos = (i, p) => {
    const a = ((i + p * 2) / n) * TAU;
    return [Math.sin(a) * R, Y + Math.cos(a) * R - 0.28, 0.32];
  };
  const kids = full
    ? seated(
        n,
        (i, p) => {
          const [x, y, z] = pos(i, p);
          return [x, y + 0.02, z, 0];
        },
        0.9,
      )
    : null;
  return {
    g: at(group(deck(4, 2.4), at(group(hub, legs, ...cups, ...(kids?.all ?? [])), 0, 0, -0.2)), 0, 0, 0),
    at(p) {
      hub.rotation.z = (-p * TAU) / 4;
      cups.forEach((c, i) => c.position.set(...pos(i, p)));
      kids?.set(p);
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
  name: 'sunflower-wheel',
  ride: { big: 6 },
  set: 'garden',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(12, running) },
};
