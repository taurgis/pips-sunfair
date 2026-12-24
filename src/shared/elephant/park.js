/**
 * @file Where the elephant stands in her lot, how her pieces become parts of the park, and when she does her trick.
 * Her ride (render/rides/) and the giants (render/giants/) both read it, and the models in art/.
 */

const TAU = Math.PI * 2;
const share = (angle) => (((angle / TAU) % 1) + 1) % 1;

/** Where she is, from the middle of her ride, in tiles. She looks at +y, to the front of the park. */
export const AT = { x: -0.45, y: -0.45 };

/**
 * A piece of her (rig.js) as a part that is drawn live (`RidePart`), written into `out`.
 * @param {Partial<import('../../contracts/picture.js').RidePart>} out
 */
export function shown(out, piece) {
  out.model = 'elephant-parts';
  out.frame = piece.shape;
  out.x = AT.x + piece.x;
  out.y = AT.y + piece.z;
  out.height = piece.y;
  out.turn = share(piece.turn);
  out.pitch = share(piece.pitch);
  out.roll = share(piece.roll);
  out.live = true;
  return /** @type {import('../../contracts/picture.js').RidePart} */ (out);
}

/**
 * Which pieces are stiff parts of one thing, so that no ink line shows where they meet. A piece that `from` names starts
 * such a thing anew (each leg at its top), one that only `in` names joins it.
 */
const ONE = [{ in: /^trunk/ }, { in: /^(head|eyes|jaw)/ }, { in: /(Upper|Lower|Foot)$/, from: /Upper$/ }];

/**
 * All pieces of her as parts, written into `list`, which grows as needed.
 * @param {Partial<import('../../contracts/picture.js').RidePart>[]} list @param {Object[]} pieces from `rig`
 */
export function allShown(list, pieces) {
  const first = ONE.map(() => -1);
  pieces.forEach((piece, i) => {
    const part = shown((list[i] ??= {}), piece);
    const one = ONE.findIndex((thing) => thing.in.test(piece.shape));
    if (one >= 0 && (first[one] < 0 || ONE[one].from?.test(piece.shape))) first[one] = i;
    part.joins = one >= 0 && first[one] !== i ? first[one] : undefined;
  });
  return /** @type {import('../../contracts/picture.js').RidePart[]} */ (list);
}

/** The ticks that her trick lasts. */
export const DEED = 60;
let deeds = [];
/** The giants give the deeds of the day, so that her ride does the trick at those ticks too. */
export function setDeeds(list) {
  deeds = list.filter((deed) => deed.kind === 'elephant');
}
/** Her deed at tick t, or undefined. */
export const deedAt = (t) => deeds.find((deed) => t >= deed.at && t < deed.at + DEED);
