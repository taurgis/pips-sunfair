/** @file What the rides of the first pixel park share: their wooden floor and their seats. */
import { box, floor, mesh, seat } from '../../kit/index.js';

export const deck = (w, h, colour = '#e9d3a4', rim = '#c98f5a') =>
  floor(mesh([box(w - 0.12, 0.12, h - 0.12, 0.05, rim, [0, 0.05, 0]), box(w - 0.3, 0.1, h - 0.3, 0.04, colour, [0, 0.11, 0])]));

/**
 * The place of one rider: a seat that moves with the part it is put into. `look` is the figure that the
 * first pixel park drew there.
 * @param {number} look
 * @param {import('../../../src/contracts/picture.js').SitName} [way]
 */
export function sitter(look, way = 'sit') {
  const m = seat(0, 0, 0, 0, way);
  m.userData.look = look;
  return m;
}

/** `n` seats that `place(i, p)` puts at [x, height, z, yaw] for each moment p of a round. */
export function seated(n, place, way = 'sit') {
  const all = Array.from({ length: n }, (_, i) => sitter(i % 3, way));
  return {
    all,
    set(p) {
      all.forEach((v, i) => {
        const [x, y, z, r] = place(i, p);
        v.position.set(x, y, z);
        v.rotation.y = r;
      });
    },
  };
}
