/**
 * @file Which picture shows a visitor: the names of the frames of art/models/animals/, and the paint that tells one
 * rabbit from another. Rabbit and duck have the form of art/models/animals/visitor.js; the four others still have the
 * pictures of the first pixel park (sketch-animal.js) until package V2.
 */

/** @typedef {import('../../contracts.js').Animal} Animal */
/** @typedef {import('../../contracts/picture.js').SitName} SitName */

/** How many ways round a seated visitor is drawn. The seats turn with their ride. */
const SEATED = Object.freeze({ sit: 8, straddle: 16 });
/** The animals that have the new form. */
const BUILT = Object.freeze(['rabbit', 'duck']);

/**
 * For each look (cap, scarf, pack) the rows of the palette in which what they wear stands out against the animal: a
 * yellow backpack is lost on a duck, a pink scarf on a rabbit.
 */
const PAINTS = Object.freeze({
  rabbit: [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4], [0, 4]],
  duck: [[0, 1, 2, 3, 5], [0, 1, 2, 3, 5], [0, 2, 3, 4, 5]],
});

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
 * The picture of somebody on their feet who looks to `turn` as a `Whereabouts` says it: 0 to +x, a quarter to +y.
 * @param {Animal} animal @param {number} look @param {number} turn
 */
export function onFoot(animal, look, turn) {
  const way = nearest(turn, 4); // +x, +y, -x, -y
  if (BUILT.includes(animal)) return `${look}.stand.${way}`;
  return `${look}.stand${way < 2 ? 2 : 0}`;
}

/**
 * The picture of somebody in a seat of a ride or on a bench, at the seat itself. `turn` as a seat says it: 0 looks to
 * +y, a quarter to +x. A `way` without a picture of its own is shown sitting; `stand` as standing.
 * @param {Animal} animal @param {number} look @param {SitName} way @param {number} turn
 */
export function inSeat(animal, look, way, turn) {
  if (way === 'stand') return onFoot(animal, look, 0.25 - turn);
  if (!BUILT.includes(animal)) return `${look}.sit${nearest(turn, 8)}`;
  const seated = way === 'straddle' ? 'straddle' : 'sit';
  return `${look}.${seated}.${nearest(turn, SEATED[seated])}`;
}
