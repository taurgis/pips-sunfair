/** @file Riding along in 3D. A stand-in until package RA: nobody can get on yet. */

/**
 * @param {import('../../contracts.js').Painter} _painter
 * @returns {import('../../contracts.js').Along}
 */
export function createAlong(_painter) {
  return {
    ready: () => Promise.resolve(false),
    enter: () => Promise.resolve(),
    draw() {},
    look() {},
    leave: () => Promise.resolve({ x: 32, y: 40, zoom: 0.5 }),
    dispose() {},
    stats: { calls: 0, triangles: 0, bytes: 0 },
  };
}
