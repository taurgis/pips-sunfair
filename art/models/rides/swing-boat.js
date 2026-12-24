/** @file The swing boat (a later area). Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { ball, both, box, cyl, group, mesh, nub, rod, turns } from '../../kit/index.js';
import { sitter, deck } from './parts.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });
const TAU = Math.PI * 2;

function build(full) {
  const boat = mesh([
    ball([0, 0, 0], [1.35, 0.52, 0.5], '#c08a55', {
      seg: [20, 10],
      shape: (v) => {
        if (v.y > 0.12) v.y = 0.12;
        v.y += v.x * v.x * 0.26;
      },
    }),
    ...[-2, -1, 0, 1, 2].map((k) => box(0.08, 0.1, 0.8, 0.03, '#8a5a34', [k * 0.38, 0.16 + k * k * 0.03, 0])),
    ...both((s) => nub([1.32 * s, 0.62, 0], [0.13, 0.24, 0.13], '#ffd23e')),
    ...both((s) => cyl(0.035, 0.035, 2.1, '#fff3dc', [0.5 * s, 1.15, 0], 6).rotateZ(0)),
  ]);
  const arm = group(boat);
  boat.position.y = -2.0;
  const frame = mesh([
    ...both((s) =>
      both((q) =>
        rod(
          [
            [1.35 * s, 0, 0.72 * q],
            [0.7 * s, 1.3, 0.68 * q],
            [0, 2.5, 0.62 * q],
          ],
          0.085,
          q > 0 ? '#ff8f7d' : '#ff6a55',
        ),
      ),
    ),
    cyl(0.09, 0.09, 1.4, '#ffd23e', [0, 0, 0], 10)
      .rotateX(Math.PI / 2)
      .translate(0, 2.5, 0),
    ...both((q) => big([0, 2.5, 0.72 * q], [0.24, 0.24, 0.08], '#ffd23e')),
  ]);
  arm.position.y = 2.5;
  const kids = full
    ? Array.from({ length: 10 }, (_, i) => {
        const v = sitter((i % 3) + 1, 0.95);
        const x = -0.95 + (i >> 1) * 0.475;
        v.position.set(x, -1.86 + x * x * 0.24, i % 2 ? 0.2 : -0.2);
        v.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
        arm.add(v);
        return v;
      })
    : null;
  return {
    g: group(deck(4, 2.6, '#b9e28d', '#8bc46a'), frame, arm),
    at(p) {
      arm.rotation.z = Math.sin(p * TAU) * (full ? 0.82 : 0);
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
  name: 'swing-boat',
  ride: { big: 6 },
  set: 'beach',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(14, running) },
};
