/**
 * @file Halloween for a child of seven, in rows and numbers (docs/themes.md section 3): autumn, laughing pumpkins and
 * friendly ghosts, never anything frightening. Its pieces are the models `halloween-*` (art/models/themes/halloween.js,
 * the set `theme-halloween`). Only something to look at: no visitor knows of it.
 */

/** Rides and stalls: every other one orange and cream, or purple and cream. */
const BUILT = [
  { roof1: '#f27a1c', roof2: '#ffe9c4', trim: '#7a50c2', post: '#6a44b0', base: '#c9a27a',
    car1: '#f27a1c', car2: '#8a5fd0', cloth: '#f27a1c', leaf: '#8f9a3e', bloom: '#ffd23e' },
  { roof1: '#7a50c2', roof2: '#ffe9c4', trim: '#f79a45', post: '#4d3a6e', base: '#c9a27a',
    car1: '#8a5fd0', car2: '#f27a1c', cloth: '#7a50c2', leaf: '#8f9a3e', bloom: '#ffd23e' },
];

export default Object.freeze({
  built: BUILT,
  /* The trees turn orange and gold, so that a wood is not one colour; bushes go rusty red. */
  trees: [{ leaf: '#ee8128', bloom: '#ffd23e' }, { leaf: '#f4bc3a', bloom: '#c9503a' }],
  plant: { leaf: '#c4553a', bloom: '#ffb03a' },
  bed: { leaf: '#8f9a3e', bloom: '#f27a1c' },
  snow: false,
  ground: 'leaves',
  /* Autumn grass with fallen leaves; warm paths with a dark plum kerb. */
  land: {
    meadow: '#b7c062', meadowMid: '#adb65a', meadowDark: '#a0aa51', meadowTuft: '#8c9844',
    garden: '#c4c76c', gardenMid: '#babd63', gardenDark: '#adb05a', gardenTuft: '#98a04c',
    forest: '#98954e', forestMid: '#8b8a46', forestDark: '#7d7d3f', forestTuft: '#6d6e37', forestSpeck: '#c9743a',
    petalWhite: '#f4a93c', petalPink: '#dd5f28', petalYellow: '#f7d04a', petalHeart: '#a83c2c',
    sand: '#ecd49c', sandMid: '#e3c98f', sandDark: '#d8bb80',
    stone: '#f6e2c0', stoneMid: '#ecd6af', stoneDark: '#e0c8a0', worn: '#c9a47c', wornDark: '#b48d68',
    edge: '#6a4a68',
  },
  /* A golden breath by day, and in the evening a violet dark in which the grass goes blue-green, not brown. */
  tint: { day: [1.04, 0.99, 0.92], dusk: [0.76, 0.62, 1.04] },
  pool: [1.16, 0.7, 0.3],
  glow: [1.4, 1.3],
  /* Leaves tumble down, and in the evening little friendly ghosts float up. */
  fall: { shape: 'leaves', colours: [[0.95, 0.52, 0.14], [0.98, 0.78, 0.22]], much: 0.17 },
  rise: 'ghosts',
  wear: 'hat',
  /* A dark cord with small bulbs, and a little pumpkin from every second point. */
  string: { step: 0.1, sag: 0.08, lights: ['light0', 'light1', 'light0', 'light2'], every: 2, hook: 2 },
  /* Orange, purple and green; two of three rockets open into a laughing pumpkin. */
  fireworks: {
    colours: [[1, 0.56, 0.14], [0.74, 0.46, 1], [0.7, 0.95, 0.36]], shape: 'pumpkin', shapeColours: [[1, 0.54, 0.1], [1, 0.9, 0.35], [0.6, 0.95, 0.35]],
  },
});
