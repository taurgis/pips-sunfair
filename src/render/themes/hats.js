/**
 * @file Where a hat goes. The bake writes the top of each head (`head`); a hat stands a little to the front of that,
 * so that it goes through no ears (tests/render/themes/hats.test.js). About half of the visitors wear one: never over
 * their own cap, and none when it rains, under their umbrellas.
 */
const TAU = Math.PI * 2;
/** The first character of a visitor's frame is their look; the first look has a cap of its own (art/models/animals). */
const CAP = '0';

/** For each animal: how far to the front of the top of its head, and how far down from it, its hat stands. */
export const HEADS = Object.freeze({
  rabbit: [0.072, -0.03], hedgehog: [0.05, -0.02], penguin: [0.03, -0.018], mouse: [0.066, -0.028], mole: [0.03, -0.018], duck: [0.02, -0.016],
});
/** Pip's is larger and sits between his ears. */
export const PIP = Object.freeze([0.15, -0.03]);
/** On the head of the elephant, in the numbers of its shape: x, height, to the front. */
export const ELEPHANT = Object.freeze({ model: 'elephant-parts', frame: 'head', at: [0, 1.18, 0.5] });

/**
 * Whether this visitor wears a hat: always the same one, on foot and on a ride.
 * @param {string} model @param {string} frame such as `1.walk.0.3` @param {number} paint their row of colours
 */
export function wears(model, frame, paint) {
  if (!(model in HEADS) || frame[0] === CAP || frame.includes('.slide')) return false;
  return (model.charCodeAt(0) * 7 + model.length * 3 + Number(frame[0]) * 5 + paint * 11) % 4 !== 0;
}

/**
 * The place of a hat from the top of a head `[x, y, height, turn]`, as [x, y, height], `[forward, down]` from it.
 * @param {number[]} head @param {readonly number[]} offset
 */
export function hatAt(head, [forward, down], into) {
  into[0] = head[0] + Math.sin(head[3] * TAU) * forward;
  into[1] = head[1] + Math.cos(head[3] * TAU) * forward;
  into[2] = head[2] + down;
  return into;
}

/**
 * A point of a shape of a part, in the numbers of the ride: rolled, tipped and turned as the part is (`RidePart`), and
 * from where it is.
 * @param {import('../../contracts/picture.js').RidePart} part @param {number} x @param {number} height @param {number} z
 */
export function onPart(part, x, height, z, into) {
  const roll = (part.roll ?? 0) * TAU;
  const pitch = (part.pitch ?? 0) * TAU;
  const turn = part.turn * TAU;
  const a = x * Math.cos(roll) - height * Math.sin(roll);
  const b = x * Math.sin(roll) + height * Math.cos(roll);
  const up = b * Math.cos(pitch) - z * Math.sin(pitch);
  const out = b * Math.sin(pitch) + z * Math.cos(pitch);
  into[0] = part.x + a * Math.cos(turn) + out * Math.sin(turn);
  into[1] = part.y - a * Math.sin(turn) + out * Math.cos(turn);
  into[2] = part.height + up;
  return into;
}
