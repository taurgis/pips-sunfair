/** @file The giant giraffe with its slide. From the first pixel park (docs/reference/park/bake/). */
import { giant } from './giant.js';
import { giraffe } from './giraffe-body.js';

/** The slide, from the top to the bottom. */
const SLIDE = [
  [0.32, 2.34, 0.62],
  [0.55, 1.82, 0.92],
  [0.85, 1.02, 1.08],
  [1.08, 0.32, 1.25],
];
const sliding = (p) =>
  Array.from({ length: 4 }, (_, i) => {
    const z = Math.min(2.999, ((i + p) / 4) * 3);
    const n = Math.floor(z);
    const u = z - n;
    return [...[0, 1, 2].map((a) => SLIDE[n][a] + (SLIDE[n + 1][a] - SLIDE[n][a]) * u), 0.7];
  });

export default giant('giraffe', giraffe, {
  fine: 6,
  // Far off it is still a giraffe: with fewer it loses its eyes, ears and horns.
  keep: 700,
  scale: 3.4,
  turn: 0.35,
  way: 'slide',
  tick: (animal, p, k) => animal.tick(p * 1.6 - 0.8, k, 0),
  seats: sliding,
});
