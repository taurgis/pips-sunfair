/**
 * @file Pip dressed for a feast, in the ride: at one with hats the hat of the feast on his forehead, before his ears,
 * which turns with his head; at one with lanterns, where nobody wears anything on their head, a small lantern on the
 * nose of the front car (a basket of the train has its own lights).
 */
import { themeOf } from '../../core/park/index.js';
import { landRow, THEMES } from '../../shared/themes/index.js';

/**
 * On his head, in the numbers of his shape: how high, how far ahead, how far tipped forward, how large, and how much
 * taller than that: a hat as low as a visitor's would be hidden by his head from where the child sits.
 */
export const HAT = Object.freeze({ up: 0.47, ahead: 0.13, tip: 0.25, size: 0.7, tall: 1.4 });
/** On the nose of a car of a coaster: how far to the child's side of its middle, where Pip does not hide it, how high and far ahead. */
export const LANTERN = Object.freeze({ aside: -0.13, up: 0.27, ahead: 0.29, size: 0.4 });

/**
 * `out` = `on` after: made `size` as large and `tall` times as tall as that, tipped forward by `tip`, and put `aside`,
 * `up` and `ahead`. Matrices of three rows of four: x, height, ahead. @param {ArrayLike<number>} on
 */
export function set(on, { aside = 0, up, ahead, size, tip = 0, tall = 1 }, out) {
  const c = Math.cos(tip) * size;
  const s = Math.sin(tip) * size;
  const local = [size, 0, 0, aside, 0, c * tall, -s, up, 0, s * tall, c, ahead];
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 4; k++) {
      out[r * 4 + k] = on[r * 4] * local[k] + on[r * 4 + 1] * local[4 + k] + on[r * 4 + 2] * local[8 + k] + (k === 3 ? on[r * 4 + 3] : 0);
    }
  }
  return out;
}

/**
 * @param {{ park: any, world: any }} on the ride
 * @param {Record<string, any>} stay where the child got on, a ride or `{ tile }`: its feast is the one he dresses for
 * @param {boolean} car whether there is a car with a nose for a lantern
 */
export function createPipWear({ park, world }, stay, car) {
  const name = themeOf(park.world, park.state, stay);
  const theme = name ? THEMES[name] : null;
  if (!theme) return null;
  const hat = theme.wear === 'hat';
  if (!hat && !car) return null;
  const model = `${name}-pip`;
  const paint = landRow(Object.keys(THEMES).indexOf(name) + 1);
  const matrices = new Float32Array(12);
  // The park view need not have shown him dressed: the shape is asked for here.
  world.recorder.painter.id(model, 'e');

  return {
    model,
    /**
     * @param {any} gather @param {Float32Array} poses of Pip's figure @param {Float32Array} carIs from the car, about its middle, to the park
     */
    add(gather, poses, carIs) {
      const entry = world.shapes.find(model, 'e');
      if (!entry) return;
      set(hat ? poses.subarray(12, 24) : carIs, hat ? HAT : LANTERN, matrices);
      const one = gather.moving.next();
      Object.assign(one, { entry, x: matrices[3], h: matrices[7], y: matrices[11], paint, how: 0, poses: 1, matrices, model });
    },
  };
}
