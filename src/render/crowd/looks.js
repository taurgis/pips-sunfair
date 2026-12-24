/**
 * @file Which picture shows a visitor: the names of the frames of art/models/animals/, which of them a moment asks for,
 * and the paint that tells one rabbit from another. All six kinds have the form of art/models/animals/visitor.js;
 * the pictures of a walk and of the postures are there for the kinds that have their walk in `WALK`.
 */

/** @typedef {import('../../contracts.js').Animal} Animal */
/** @typedef {import('../../contracts.js').Whereabouts} Whereabouts */
/** @typedef {import('../../contracts/picture.js').SitName} SitName */

/**
 * How each animal walks: the tiles of ground in one round (a rabbit: one hop, a duck: two steps) and the pictures of
 * that round. A foot on the ground moves at most `stride / frames / 2` from where it was put.
 */
export const WALK = Object.freeze({
  rabbit: Object.freeze({ stride: 0.5, frames: 16 }),
  duck: Object.freeze({ stride: 0.32, frames: 12 }),
  hedgehog: Object.freeze({ stride: 0.26, frames: 10 }),
  penguin: Object.freeze({ stride: 0.28, frames: 10 }),
  mouse: Object.freeze({ stride: 0.24, frames: 8 }),
  mole: Object.freeze({ stride: 0.34, frames: 12 }),
  // the three regular guests, each a model of its own (core/wishes)
  'guest-rabbit': Object.freeze({ stride: 0.36, frames: 12 }),
  'guest-mouse': Object.freeze({ stride: 0.2, frames: 8 }),
  'guest-mole': Object.freeze({ stride: 0.22, frames: 12 }),
});

/**
 * The postures on one's feet: how many pictures, whether there is one for each of the four ways (the others look at the
 * child), and how many ticks a picture stays.
 */
export const POSTURES = Object.freeze({
  wait: { count: 2, ways: 4, ticks: 4 },
  look: { count: 1, ways: 4, ticks: 1 },
  want: { count: 1, ways: 1, ticks: 1 },
  wiggle: { count: 2, ways: 1, ticks: 0.4 },
  sad: { count: 1, ways: 1, ticks: 1 },
  eat: { count: 2, ways: 1, ticks: 0.7 },
  cheer: { count: 2, ways: 1, ticks: 0.5 },
  hot: { count: 2, ways: 1, ticks: 0.8 },
  shake: { count: 2, ways: 1, ticks: 0.2 },
});

/** @param {Animal} animal whether this kind has its pictures of walking and of the postures */
const walks = (animal) => WALK[animal] !== undefined;

/**
 * For each look (cap, scarf, pack) the rows of the palette in which what they wear stands out against the animal: a
 * yellow backpack is lost on a duck, a pink scarf on a rabbit.
 */
const PAINTS = Object.freeze({
  rabbit: [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4], [0, 4]],
  duck: [[0, 1, 2, 3, 5], [0, 1, 2, 3, 5], [0, 2, 3, 4, 5]],
  hedgehog: [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 4, 5]],
  penguin: [[0, 2, 4, 5], [0, 2, 4, 5], [0, 4]],
  mouse: [[0, 1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [0, 4]],
  mole: [[0, 2, 4, 5], [0, 2, 4, 5], [0, 4]],
});

/** How many ways round a seated visitor is pictured. */
export const SEATED = Object.freeze({ sit: 8, straddle: 16 });

const nearest = (turn, count) => ((Math.round(turn * count) % count) + count) % count;

/**
 * The row of the palette of visitor `n`: the same one all day.
 * @param {Animal} animal @param {number} look 0, 1 or 2 @param {number} n
 */
export function paintOf(animal, look, n) {
  const rows = PAINTS[animal]?.[look] ?? [0];
  return rows[n % rows.length];
}

/**
 * The picture of somebody who stands still and looks to `turn` as a `Whereabouts` says it: 0 to +x, a quarter to +y.
 * @param {Animal} animal @param {number} look @param {number} turn
 */
export function onFoot(animal, look, turn) {
  const way = nearest(turn, 4); // +x, +y, -x, -y
  return `${look}.stand.${way}`;
}

/**
 * The picture of somebody who walks and has covered `far` tiles.
 * @param {Animal} animal @param {number} look @param {number} turn @param {number} far
 */
export function walking(animal, look, turn, far) {
  const gait = WALK[animal];
  if (!gait) return onFoot(animal, look, turn);
  return `${look}.walk.${nearest(turn, 4)}.${nearest(far / gait.stride, gait.frames)}`;
}

/**
 * The picture of a posture. `n`: which of its pictures, any whole number.
 * @param {Animal} animal @param {number} look @param {keyof typeof POSTURES} name @param {number} turn @param {number} n
 */
export function posture(animal, look, name, turn, n) {
  if (!walks(animal)) return onFoot(animal, look, turn);
  const { count, ways } = POSTURES[name];
  return ways > 1 ? `${look}.${name}.${nearest(turn, ways)}.${n % count}` : `${look}.${name}.${n % count}`;
}

/** @param {Whereabouts} where @returns {keyof typeof POSTURES} what somebody does who does not walk */
function postureOf(where) {
  const mood = where.mood;
  if (mood === 'toilet') return 'wiggle';
  if (mood === 'hungry' || mood === 'thirsty') return 'want';
  if (mood === 'hot') return 'hot';
  if (mood === 'wet') return 'shake';
  if (mood === 'afraid' || mood === 'waiting') return 'sad';
  if (where.doing === 'look') return 'look';
  if (where.doing === 'stall') return 'eat';
  if (where.doing === 'play') return 'cheer';
  return 'wait';
}

/**
 * The picture of a seated visitor. `turn`: that of the models, 0 looks to +y, a quarter to +x. For rides the shape of
 * `seatShape` takes its place; the pictures of sitting astride go when the park draws every rider from it.
 * @param {Animal} animal @param {number} look @param {SitName} way @param {number} turn
 */
export function inSeat(animal, look, way, turn) {
  if (way === 'stand') return onFoot(animal, look, 0.25 - turn);
  const seated = way === 'straddle' ? 'straddle' : 'sit';
  return `${look}.${seated}.${nearest(turn, SEATED[seated])}`;
}

/**
 * The picture of somebody on a bench who looks to `turn`, as a `Whereabouts` says it.
 * @param {Animal} animal @param {number} look @param {number} turn
 */
export const onBench = (animal, look, turn) => inSeat(animal, look, 'sit', 0.25 - turn);

/**
 * The picture of visitor `n` on their feet or on a bench, at tick `t` (with its fraction). `moving`: whether they get
 * on, so that somebody who moves up in a line steps along. In calm motion a posture stays on its first picture.
 * @param {Animal} animal @param {number} look @param {Whereabouts} where @param {number} t @param {number} n
 * @param {{ moving: boolean, calm?: boolean }} how
 */
export function pictureAt(animal, look, where, t, n, { moving, calm = false }) {
  if (moving) return walking(animal, look, where.turn, where.far);
  if (where.doing === 'sit') return onBench(animal, look, where.turn);
  /* Only a regular guest waves, at the gate; its models have the two pictures for it. */
  if (where.doing === 'wave') return `${look}.wave.${calm ? 0 : Math.floor(t / 1.5) % 2}`;
  const name = postureOf(where);
  // not everybody at the same moment
  const step = calm ? 0 : Math.floor(t / POSTURES[name].ticks + n * 0.37);
  return posture(animal, look, name, where.turn, step);
}

/**
 * The shape of a rider, for what is drawn live (`RidePart.frame`): the same names for all six kinds, with the paint of
 * `paintOf`. `slide`: lying back with the legs ahead; `hold`: paws on a wheel or a bar; `up`: arms up.
 * @param {Animal} animal @param {number} look @param {SitName|'hold'|'up'} way
 */
export function seatShape(animal, look, way) {
  if (way === 'none') return `${look}.sit`;
  return `${look}.${way}`;
}
