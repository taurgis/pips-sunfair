/**
 * @file Where things are on the Moonflower (docs/rides/moonflower.md): the cup, the bridge, the turntable and the six
 * leaves on it. Pure numbers, in tiles from the middle of the flower, for the model in art/ and for the movement.
 */

/** The cup that the petals stand on: its rim, and how high. */
export const CUP = Object.freeze({ radius: 2.15, height: 0.98 });
/** The bridge: its foot on the ground and its hinge on the rim of the cup, in front, at angle 0. */
export const BRIDGE = Object.freeze({ foot: 2.85, top: 2.05, height: 0.98, width: 0.42 });
/** The turntable: its floor stands `floor` high when it is down. */
export const DISC = Object.freeze({ radius: 1.75, floor: 1.02, rise: 0.95 });
/**
 * The six leaves, at `ring` from the middle, each for three side by side: `beside` apart, their floor `seat` above
 * that of the turntable. The first lies half a sixth past the bridge, so that the way in comes between two.
 */
export const LEAF = Object.freeze({ count: 6, ring: 1.22, beside: 0.38, seat: 0.2, width: 1.12, first: 1 / 12 });
/** Riders walk on this ring of the turntable, between the heart and the bars of the leaves. */
export const AISLE = 0.7;

/**
 * The fence round the lot, in pictures of one short length that are put side by side: one long picture of it would be
 * mostly empty. From the lot (lotOf): how long a piece of each side is, and where the middle of each piece stands.
 * @param {{ left: number, right: number, back: number, front: number, door: number[], exit: number[], booth: number[] }} lot
 */
export function fenceOf(lot) {
  const run = (name, from, to) => {
    const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1])));
    const long = [(to[0] - from[0]) / n, (to[1] - from[1]) / n];
    return { name, long, at: Array.from({ length: n }, (_, i) => [from[0] + long[0] * (i + 0.5), from[1] + long[1] * (i + 0.5)]) };
  };
  return [
    run('back', [lot.left, lot.back], [lot.booth[0] - 0.22, lot.back]),
    run('left', [lot.left, lot.back], [lot.left, lot.front]),
    run('right', [lot.right, lot.booth[1] + 0.22], [lot.right, lot.front]),
  ];
}
