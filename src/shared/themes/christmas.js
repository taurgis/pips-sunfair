/**
 * @file Christmas, in rows and numbers (docs/themes.md section 3). Its pieces are the models `christmas-*`
 * (art/models/themes/christmas.js, the set `theme-christmas`). Only something to look at: no visitor knows of it.
 */

/** Rides and stalls: every other one red and white, or green and white. */
const BUILT = [
  { roof1: '#dd3338', roof2: '#fff8ea', trim: '#efbe42', post: '#fff8ea', base: '#e9d6b0',
    car1: '#dd3338', car2: '#2f8f5b', cloth: '#dd3338', leaf: '#3f9a63', bloom: '#dd3338' },
  { roof1: '#2a8c5a', roof2: '#fff8ea', trim: '#efbe42', post: '#fff8ea', base: '#e9d6b0',
    car1: '#2a8c5a', car2: '#dd3338', cloth: '#2a8c5a', leaf: '#3f9a63', bloom: '#efbe42' },
];

/* What grows: darker fir green, and frost for blossom. */
const PLANT = { leaf: '#3f9a63', bloom: '#e4eefb' };

export default Object.freeze({
  built: BUILT,
  trees: [PLANT, PLANT],
  plant: PLANT,
  bed: PLANT,
  /* Snow lies on what is built and grows, and drifts over the edges of the paths. */
  snow: true,
  ground: 'drifts',
  /* Snow on the grass, the sand and the rocks: what were tufts and flowers are soft blue hollows in it. Paths are a
   * little darker than as made, so that they read in grey; snow drifts over their edges (gl/land-shader.js). */
  land: {
    meadow: '#eaf3fb', meadowMid: '#e1eef8', meadowDark: '#d3e4f3', meadowTuft: '#c4daee',
    garden: '#eef6fd', gardenMid: '#e5f0f9', gardenDark: '#d8e7f4', gardenTuft: '#c8dded',
    petalWhite: '#ffffff', petalPink: '#ffffff', petalYellow: '#f8fbff', petalHeart: '#c4daee',
    forest: '#dcebf2', forestMid: '#cfe1ea', forestDark: '#c0d6e0', forestTuft: '#a9c6d4', forestSpeck: '#b4cbd6',
    sand: '#eeeee9', sandMid: '#e5e6e3', sandDark: '#d8dbdb', sandSpeck: '#c9ccd0',
    rock: '#e6e0e4', rockMid: '#d8d0d7', rockDark: '#c5bbc6', rockSpeck: '#b5a9b8',
    stone: '#ecd5b8', stoneMid: '#e2c8ab', stoneDark: '#d6b99d', worn: '#d8ba9c', wornDark: '#c6a58a',
    edge: '#8f8190',
  },
  /* The colour of the light, only when the whole park wears it: a breath by day, and in the evening a deeper, bluer dark
   * on the snow, so that the lamps and the strings win. */
  tint: { day: [0.97, 1, 1.05], dusk: [0.64, 0.8, 0.98] },
  /* The colour that lamp light gives what it falls on. */
  pool: [1.02, 0.83, 0.56],
  /* How far and how strong the pieces glow. */
  glow: [1.35, 1.25],
  /* What comes down: its shape, two colours and how much. And what rises in the evening. Nothing of it in calm motion. */
  fall: { shape: 'flakes', colours: [[1, 1, 1], [1, 1, 1]], much: 0.45 },
  rise: null,
  /* What the visitors wear: a hat on their head, or a lantern at their paw. */
  wear: 'hat',
  /* A string from point to point of a rim: a cord every `step` tiles that hangs through, a light on every `every`th
   * piece of it, and something from every `hook`th point. */
  string: { step: 0.11, sag: 0.07, lights: ['light0', 'light1', 'light0', 'light2'], every: 2, hook: 2 },
  /* For the fireworks of an evening with this theme. */
  fireworks: { colours: [[1, 1, 1], [1, 0.36, 0.36], [0.45, 0.95, 0.6], [1, 0.85, 0.4]], shape: 'star' },
});
