/** @file The Moonflower (docs/rides/moonflower.md): 18 seats on six leaves, one of a kind, a round of 61 s. */

/**
 * The yard lies in front, between the two gates and under petals that hang above head height: ten places from the door
 * to the right, and seventeen back along the front, with a strip to walk in below. The way out is far to the left, so
 * that the row back fits.
 */
const line = /** @type {[number, number][]} */ ([]);
for (let i = 0; i < 10; i++) line.push([(434 + i * 39) / 100, 7.09]);
for (let i = 0; i < 17; i++) line.push([(785 - i * 39) / 100, 7.48]);

/** @type {import('../../../contracts.js').RideSpec} */
export default {
  kind: 'moonflower', sides: 4, area: 'garden', w: 8, h: 8, cx: 4, cy: 4, front: 6.88,
  seats: 18, round: 102, wild: 1, once: true, tall: 2.7,
  line, door: [4.34, 6.88], exit: [1.25, 6.88],
};
