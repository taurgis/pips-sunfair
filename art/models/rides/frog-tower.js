/** @file The frog tower (a later area). Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { INK, ball, both, cyl, group, mesh, nub, turns } from '../../kit/index.js';
import { sitter, deck } from './parts.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });
const TAU = Math.PI * 2;

function build(full) {
  const stem = mesh([
    cyl(0.13, 0.2, 4.4, '#6cc35a', [0, 2.2, 0], 12),
    ...[1.1, 2.3, 3.4].flatMap((y, i) => [nub([i % 2 ? 0.32 : -0.32, y, 0.1], [0.3, 0.06, 0.16], '#8bd36f')]),
    big([0, 4.5, 0], [0.55, 0.12, 0.55], '#ff9dbb'),
    ...Array.from({ length: 8 }, (_, i) =>
      ball([Math.sin((i * TAU) / 8) * 0.5, 4.62, Math.cos((i * TAU) / 8) * 0.5], [0.17, 0.22, 0.12], i % 2 ? '#ffb9cb' : '#ff8fae', {
        seg: [9, 7],
        rot: [0, (i * TAU) / 8, 0],
      }),
    ),
    nub([0, 4.68, 0], [0.2, 0.16, 0.2], '#ffd23e'),
  ]);
  const frog = mesh([
    big([0, 0.35, 0], [0.66, 0.4, 0.6], '#5fb552'),
    big([0, 0.26, 0.2], [0.5, 0.28, 0.45], '#c9ecab'),
    ...both((s) => big([0.3 * s, 0.78, 0.26], [0.17, 0.18, 0.16], '#5fb552')),
    ...both((s) => nub([0.31 * s, 0.82, 0.38], [0.1, 0.11, 0.06], '#ffffff')),
    ...both((s) => nub([0.31 * s, 0.82, 0.43], [0.05, 0.06, 0.03], INK)),
    ...both((s) => nub([0.62 * s, 0.14, 0.15], [0.2, 0.13, 0.35], '#4d9a3f')),
  ]);
  if (full)
    [
      [-0.42, -0.1],
      [0.42, -0.1],
      [-0.2, -0.38],
      [0.2, -0.38],
    ].forEach(([x, z], i) => {
      const v = sitter(i % 3);
      v.position.set(x, 0.6, z);
      frog.add(v);
    });
  return {
    g: group(deck(2, 2, '#b9e28d', '#8bc46a'), stem, frog),
    at(p) {
      const u = p < 0.6 ? 0.5 - 0.5 * Math.cos((p / 0.6) * Math.PI) : 0.5 + 0.5 * Math.cos(((p - 0.6) / 0.4) * Math.PI);
      frog.position.y = 0.15 + (full ? u * 3.0 : 0);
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
  name: 'frog-tower',
  ride: { big: 6 },
  set: 'forest',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(12, running) },
};
