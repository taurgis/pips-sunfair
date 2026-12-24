/** @file A fixed number for a few numbers, and a smooth field of them. Whole numbers and + - * / only. */

/** @returns {number} between 0 and 1, the same on every device */
export function rnd(a, b = 0, c = 0) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const soft = (t) => t * t * (3 - 2 * t);

/** @returns {number} between -0.5 and 0.5, changing smoothly over x and y */
export function wobble(x, y, seed) {
  const a = Math.floor(x);
  const b = Math.floor(y);
  const u = soft(x - a);
  const v = soft(y - b);
  const at = (i, j) => rnd(i + 50, j + 50, seed);
  const top = at(a, b) * (1 - u) + at(a + 1, b) * u;
  const bottom = at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u;
  return top * (1 - v) + bottom * v - 0.5;
}
