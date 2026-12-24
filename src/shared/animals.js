/** @file The kinds of visitors. Package DY owns this file. */

/** @type {readonly import('../contracts.js').Animal[]} */
export const ANIMALS = Object.freeze(['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck']);

/** How deep each stands, from nose to tail, in tiles: measured on its model, and held by a test. */
export const DEEP = Object.freeze({ rabbit: 0.36, hedgehog: 0.38, penguin: 0.35, mouse: 0.37, mole: 0.37, duck: 0.36 });
