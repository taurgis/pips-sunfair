/** @file The turtle ride (a later area). Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import { at, group, turns } from '../../kit/index.js';
import { turtle } from '../giants/turtle-body.js';
import { sitter, deck } from './parts.js';

const TAU = Math.PI * 2;

function build(full) {
  const m = turtle();
  m.g.scale.setScalar(1.12);
  const spin = m.g.children[0];
  const [l0, l1, l2, l3, head, shell] = spin.children;
  const kids = full
    ? [0, 1, 2, 3].map((i) => {
        const v = sitter(i % 3);
        const a = (i * TAU) / 4 + 0.78;
        v.position.set(Math.sin(a) * 0.62, 0.84, Math.cos(a) * 0.62);
        v.rotation.y = a;
        spin.add(v);
        return v;
      })
    : null;
  return {
    g: group(deck(3, 3, '#b9e28d', '#8bc46a'), at(m.g, 0, 0.12, 0)),
    at(p) {
      spin.rotation.y = p * TAU;
      [l0, l1, l2, l3].forEach((l, i) => {
        l.position.y = full ? Math.max(0, Math.sin(p * TAU * 3 + (i === 0 || i === 3 ? 0 : Math.PI))) * 0.12 : 0;
      });
      shell.position.y = full ? Math.abs(Math.sin(p * TAU * 3)) * 0.03 : 0;
      head.rotation.x = full ? Math.sin(p * TAU) * 0.08 : 0.3;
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
  name: 'turtle-ride',
  ride: { big: 6 },
  set: 'forest',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(16, running) },
};
