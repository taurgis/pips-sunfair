/** @file The teacups round their pot. Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, cyl, donut, group, mesh, nub, rod, turns } from '../../kit/index.js';
import { sitter, deck } from './parts.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });
const TAU = Math.PI * 2;

function build(full) {
  const c = (i) =>
    mesh([
      cyl(0.38, 0.24, 0.36, ['#ff9dbb', '#8bd3f5', '#ffe08a'][i], [0, 0.42, 0], 18),
      donut(0.38, 0.045, '#ffffff', [0, 0.6, 0], [Math.PI / 2, 0, 0], TAU, 20),
      donut(0.13, 0.04, '#ffffff', [0.48, 0.44, 0], [0, 0, 0], TAU, 14),
      cyl(0.46, 0.4, 0.05, '#ffffff', [0, 0.24, 0], 20),
      ...[0, 1, 2, 3].map((k) => nub([Math.sin(k * 1.57) * 0.34, 0.42, Math.cos(k * 1.57) * 0.34], [0.07, 0.07, 0.05], '#ffffff')),
    ]);
  const plate = mesh([
    cyl(1.3, 1.34, 0.12, '#8bd3a0', [0, 0.18, 0], 36),
    ...[0, 1, 2, 3, 4, 5].map((k) =>
      nub([Math.sin((k * TAU) / 6) * 1.1, 0.25, Math.cos((k * TAU) / 6) * 1.1], [0.13, 0.03, 0.13], '#fff8ea'),
    ),
  ]);
  const pot = mesh([
    big([0, 0.55, 0], [0.34, 0.32, 0.34], '#ffffff'),
    nub([0, 0.88, 0], [0.09, 0.08, 0.09], '#ff6a55'),
    rod(
      [
        [0.28, 0.5, 0],
        [0.48, 0.6, 0],
        [0.55, 0.78, 0],
      ],
      0.06,
      '#ffffff',
    ),
    donut(0.17, 0.045, '#ffffff', [-0.36, 0.58, 0], [0, 0, 0], TAU, 14),
    ...[0, 1, 2, 3, 4].map((k) => nub([Math.sin(k * 1.256) * 0.31, 0.55, Math.cos(k * 1.256) * 0.31], [0.08, 0.08, 0.05], '#ff9dbb')),
  ]);
  const cs = [0, 1, 2].map((i) => c(i));
  const kids = full
    ? cs.flatMap((q, i) =>
        [0, 1, 2].map((j) => {
          const v = sitter(i + j);
          v.position.set(Math.sin(j * 2.09) * 0.17, 0.42, Math.cos(j * 2.09) * 0.17);
          v.rotation.y = j * 2.09 + Math.PI;
          q.add(v);
          return v;
        }),
      )
    : null;
  const spin = group(plate, pot, ...cs);
  return {
    g: group(deck(3, 3, '#fff3dc', '#ff9dbb'), spin),
    at(p) {
      spin.rotation.y = ((p * TAU) / 3) * 0;
      cs.forEach((q, i) => {
        const a = ((i + p * 1) * TAU) / 3;
        q.position.set(Math.sin(a) * 0.84, 0, Math.cos(a) * 0.84);
        q.rotation.y = -p * TAU;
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
  name: 'teacups',
  ride: { big: 6 },
  set: 'meadow',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(12, running) },
};
