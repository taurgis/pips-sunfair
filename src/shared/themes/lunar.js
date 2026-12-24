/**
 * @file Chinese New Year, in rows and numbers (docs/themes.md section 3). Its pieces are the models `lunar-*`
 * (art/models/themes/lunar.js, the set `theme-lunar`). Red and gold, spring blossom, lanterns and mandarin trees, as
 * the people who celebrate it put up; no writing and no white. Only something to look at: no visitor knows of it.
 */

/** Rides and stalls: every other one red with gold stripes, or gold with red. */
const BUILT = [
  { roof1: '#d9262c', roof2: '#ffd257', trim: '#f2b52c', post: '#c2352f', base: '#f0c9a0',
    car1: '#d9262c', car2: '#f2b52c', cloth: '#d9262c', leaf: '#2f8f5b', bloom: '#ff6a8a' },
  { roof1: '#f2b52c', roof2: '#d9262c', trim: '#ffd257', post: '#b82a2a', base: '#f0c9a0',
    car1: '#f2b52c', car2: '#d9262c', cloth: '#f2b52c', leaf: '#2f8f5b', bloom: '#ff6a8a' },
];

export default Object.freeze({
  built: BUILT,
  /* Plum and peach trees in blossom: pink, and a deeper rose. */
  trees: [{ leaf: '#ff9dbb', bloom: '#ffd257' }, { leaf: '#f4668c', bloom: '#ffd257' }],
  /* Bushes and hedges stay fresh green, with red and pink flowers. */
  plant: { leaf: '#5bb75a', bloom: '#ff6a8a' },
  bed: { leaf: '#3f9a63', bloom: '#e8343c' },
  snow: false,
  /* Petals of blossom and red paper lie along the paths. */
  ground: 'petals',
  /* Young spring grass with petals in it; warm paths with a red kerb, so that they read in grey too. */
  land: {
    meadow: '#9bdc72', meadowMid: '#90d36a', meadowDark: '#84c861', meadowTuft: '#73b656',
    garden: '#a6e27c', gardenMid: '#9bd973', gardenDark: '#8ecd69', gardenTuft: '#7cbc5c',
    petalWhite: '#ffc2d4', petalPink: '#ff7f9f', petalYellow: '#e8343c', petalHeart: '#ffd257',
    stone: '#ffecc6', stoneMid: '#fbe1b4', stoneDark: '#f4d4a2', worn: '#e8b88a', wornDark: '#d9a072',
    edge: '#c2352f',
  },
  /* A warm breath by day, and in the evening a deep plum dark in which the red lanterns shine. */
  tint: { day: [1.03, 1, 0.96], dusk: [0.84, 0.6, 0.8] },
  pool: [1.14, 0.66, 0.46],
  glow: [1.45, 1.3],
  /*
   * A few petals of blossom come down. No sky lanterns rise: they are banned in many places and harm animals, and a
   * child should not learn to copy them (docs/research/chinese-new-year.md).
   */
  fall: { shape: 'petals', colours: [[1, 0.66, 0.76], [1, 0.84, 0.88]], much: 0.12 },
  rise: null,
  wear: 'lantern',
  /* No green caps: a green hat is an insult in Chinese. A visitor with one wears red instead (rows of shared/palette.js). */
  caps: { 2: 0 },
  /* A golden cord with a red lantern from every point, and a small gold light now and then. */
  string: { step: 0.1, sag: 0.06, lights: ['light0', 'light1'], every: 3, hook: 1 },
  /* Gold, red and pink; two of three rockets open into a blossom. */
  fireworks: {
    colours: [[1, 0.8, 0.3], [1, 0.3, 0.24], [1, 0.6, 0.72]], middle: [1, 0.9, 0.55],
    shape: 'blossom', shapeColours: [[1, 0.45, 0.5], [1, 0.82, 0.34], [1, 0.82, 0.34]],
  },
});
