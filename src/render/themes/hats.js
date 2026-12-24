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

/**
 * In a theme with lanterns instead of hats: where the paw that holds one is, from where the animal stands: how far to
 * the front, to the side, and how high (tests/render/themes/hats.test.js measures that the lantern goes through nothing).
 */
export const HANDS = Object.freeze({
  rabbit: [0.11, 0.18, 0.18], hedgehog: [0.11, 0.18, 0.18], penguin: [0.11, 0.18, 0.18], mouse: [0.08, 0.18, 0.18],
  duck: [0.11, 0.165, 0.2],
});
/** Postures in which the paws are busy or wave about, or somebody sits: no lantern then. The mole holds none: too round. */
const BUSY = /\.(sit|straddle|slide|hold|up|eat|cheer|wiggle|hot|shake|want|sad)/;

/**
 * Whether this visitor carries a lantern: about half of them, always the same ones, and only with their paws free.
 * @param {string} model @param {string} frame @param {number} paint
 */
export function carries(model, frame, paint) {
  if (!(model in HANDS) || BUSY.test(frame)) return false;
  return (model.charCodeAt(0) * 7 + model.length * 3 + Number(frame[0]) * 5 + paint * 11) % 2 === 0;
}

/**
 * The place of a paw for somebody at [x, y] who looks to `turn`, as [x, y, height]. It is the paw towards the child,
 * who looks from between +x and +y, so that the lantern is never hidden behind whoever holds it.
 * @param {number} x @param {number} y @param {number} turn @param {readonly number[]} offset
 */
export function heldAt(x, y, turn, [forward, side, up], into) {
  const sin = Math.sin(turn * TAU);
  const cos = Math.cos(turn * TAU);
  const s = cos - sin >= 0 ? 1 : -1;
  into[0] = x + sin * forward + cos * s * side;
  into[1] = y + cos * forward - sin * s * side;
  into[2] = up;
  return into;
}

/**
 * Pip and the elephant wear nothing on their heads in a theme with lanterns: a lantern hangs on the pole of Pip's flag
 * and a great one on the roof of the elephant's tower. Pip's hangs this far under the knob, so that it is never higher
 * than the flag, which goes under the rails of a coaster.
 */
export const DROP = 0.34;
/** The knob of the one large flag that stands for him seen from far (art/models/pip.js). */
export const FAR_KNOB = 3.6;
/**
 * Of his own flag, drawn live: how far the knob is from the upper half of the pole, against how far the pennant is from
 * it (tests/render/themes/lanterns.test.js holds this to render/pip/flag.js).
 */
const PAST = 0.95 / (0.95 - 0.3);

/**
 * The knob of his flag, as [x, y, height], from two of its parts: the upper half of the pole and the pennant.
 * @param {{ x: number, y: number, height: number }} upper @param {{ x: number, y: number, height: number }} cloth
 */
export function knobOf(upper, cloth, into) {
  into[0] = upper.x + (cloth.x - upper.x) * PAST;
  into[1] = upper.y + (cloth.y - upper.y) * PAST;
  into[2] = upper.height + (cloth.height - upper.height) * PAST;
  return into;
}

/**
 * The roof of the tower beside the elephant, in the numbers of her ride: x, y, height (tests/render/themes/worn.test.js
 * holds them to the tower of render/rides/elephant.js).
 */
export const ROOF = Object.freeze([1.3, -2.575, 5.24]);

/** On the head of the elephant, in the numbers of its shape: x, height, to the front. */
export const ELEPHANT = Object.freeze({ model: 'elephant-parts', frame: 'head', at: [0, 1.18, 0.5] });

/**
 * Whether this is a visitor who wears their own cap. @param {string} model @param {string} frame such as `0.walk.0.3`
 */
export const capped = (model, frame) => model in HEADS && frame[0] === CAP;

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
