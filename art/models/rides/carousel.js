/** @file The carousel: eight animals on poles. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { both, cyl, donut, group, mesh, nub, striped, turns } from '../../kit/index.js';
import { seated, deck } from './parts.js';

const TAU = Math.PI * 2;

function build(full) {
  const animal = (c, d) => [
    nub([0, 0.42, 0], [0.13, 0.13, 0.25], c),
    nub([0, 0.62, 0.23], [0.09, 0.11, 0.13], c),
    nub([0, 0.55, 0], [0.11, 0.05, 0.1], d),
    ...both((q) => both((e) => cyl(0.028, 0.028, 0.24, c, [0.07 * q, 0.24, 0.14 * e], 6))),
    cyl(0.022, 0.022, 1.5, '#ffd23e', [0, 0.75, 0], 6),
    nub([0, 0.5, -0.26], [0.05, 0.1, 0.07], d),
  ];
  const n = 8,
    top = mesh([
      cyl(1.32, 1.36, 0.14, '#fff0cf', [0, 0.2, 0], 40),
      donut(1.34, 0.05, '#ff6a55', [0, 0.27, 0], [Math.PI / 2, 0, 0]),
      cyl(0.34, 0.4, 1.4, '#fff3dc', [0, 0.9, 0], 18),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
        nub([Math.sin((i * TAU) / 8) * 0.38, 0.95, Math.cos((i * TAU) / 8) * 0.38], [0.09, 0.2, 0.06], i % 2 ? '#5fc4ee' : '#ffd23e'),
      ),
      ...striped(1.5, 0.72, 1.98, '#ff6a55', '#fff8ea', 16),
      donut(1.44, 0.06, '#ffd23e', [0, 1.62, 0], [Math.PI / 2, 0, 0], TAU, 48),
      ...Array.from({ length: 16 }, (_, i) =>
        nub(
          [Math.sin(((i + 0.5) * TAU) / 16) * 1.45, 1.55, Math.cos(((i + 0.5) * TAU) / 16) * 1.45],
          [0.09, 0.11, 0.06],
          i % 2 ? '#ff6a55' : '#fff8ea',
        ),
      ),
      nub([0, 2.42, 0], [0.13, 0.15, 0.13], '#ffd23e'),
    ]);
  const beasts = Array.from({ length: n }, (_, i) =>
    mesh(
      animal(
        ...[
          ['#ffffff', '#ff8f7d'],
          ['#c98f5a', '#5fc4ee'],
        ][i % 2],
      ),
    ),
  );
  const place = (i, p) => {
    const a = ((i + p * 2) * TAU) / n;
    return [Math.sin(a) * 1.02, 0.24 + Math.sin((p * 2 + (i % 2) * 0.5) * TAU) * 0.07, Math.cos(a) * 1.02, a + Math.PI / 2];
  };
  const kids = full
    ? seated(
        n,
        (i, p) => {
          const [x, y, z, r] = place(i, p);
          return [x, y + 0.54, z, r];
        },
        'straddle',
      )
    : null;
  return {
    g: group(deck(3, 3), top, ...beasts, ...(kids?.all ?? [])),
    at(p) {
      top.rotation.y = (p * TAU) / 4;
      beasts.forEach((b, i) => {
        const [x, y, z, r] = place(i, p);
        b.position.set(x, y - 0.0, z);
        b.rotation.y = r;
      });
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
  name: 'carousel',
  ride: { big: 6 },
  set: 'meadow',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(12, running) },
};
