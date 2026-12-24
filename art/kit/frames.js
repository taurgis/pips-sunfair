/** @file The names of a model's pictures. */

/** `n` pictures '0' to 'n-1' of a round: `make(p)` with p from 0 up to 1. */
export function turns(n, make, prefix = '') {
  return Object.fromEntries(Array.from({ length: n }, (_, i) => [`${prefix}${i}`, () => make(i / n)]));
}

/** Sixteen directions for a part that moves: `make(turn)`, turn 0 to 1; 0 looks to +z, a quarter to +x. */
export const directions = (make, prefix = 'd', n = 16) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`${prefix}${i}`, () => make(i / n)]));
