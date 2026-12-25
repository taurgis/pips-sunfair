/** @file The giant goat. From the first pixel park (docs/reference/park/bake/). */
import { giant } from './giant.js';
import { goat } from './goat-body.js';

export default giant('goat', goat, {
  scale: 2.9,
  // Far off it still has its eyes and its horns.
  keep: 700,
  tick: (animal, p, k) => animal.tick(-0.9 + 1.8 * p, k, 0),
  seats: () => [
    [-0.2, 1.18, -0.12],
    [0.2, 1.18, -0.12],
    [0, 1.2, -0.24],
    [0, 1.18, 0.02],
  ],
});
