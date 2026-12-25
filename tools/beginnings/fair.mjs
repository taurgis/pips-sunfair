/**
 * @file The village fair (docs/plan.md, TP1): ten rides from the meadow and the garden, without water or train, in
 * the middle of the island where a child lands. The largest first, or a coaster loses its looping. Open grass is
 * left beside the avenue for what the child wants to add.
 */
import { withSigns } from '../coaster/signs.mjs';

/** @typedef {import('./build.mjs').Placing} Placing */

/** The same kind at each of these places. @param {string} kind @param {...[number, number]} at @returns {Placing[]} */
const each = (kind, ...at) => at.map(([x, y]) => /** @type {Placing} */ (['thing', kind, x, y]));

/** @returns {Placing[]} */
export default function fair() {
  return [
    ['track', withSigns(40.5, 25, 5, 4.5, [{ t: 0.4, kind: 'loop', r: 1.4 }])],
    ['ride', 'sunflower-wheel', 35, 50, 0],
    ['ride', 'carousel', 27, 50, 0],
    ['ride', 'caterpillar-train', 35, 43, 0],
    ['ride', 'teacups', 26, 43, 0],
    ['ride', 'giraffe-slide', 27, 58, 0],
    ['ride', 'swan-pond', 47, 58, 0],
    ['ride', 'sunflower-wheel', 21, 58, 0],
    ['ride', 'carousel', 17, 52, 0],
    ['ride', 'teacups', 40, 37, 0],
    // The square where the avenue meets the fair.
    ['path', 29, 52, 30, 53],
    // The stalls and the green. Which stall stands where was searched for, so that a first day in the fair leaves only a few
    // wishes on the sun: a day changes a lot with every stall that moves, so after a change here, count them again.
    ...each('icecream', [30, 47]),
    ...each('chips', [34, 57], [26, 54], [46, 50], [26, 49], [29, 58], [30, 40]),
    ...each('drinks', [30, 50], [33, 40], [26, 55], [46, 57]),
    ...each('toilet', [34, 60], [35, 25], [20, 55]),
    ...each('lamp', [20, 57], [37, 60], [23, 49], [45, 48], [34, 56], [36, 52], [35, 42]),
    ...each('bin', [27, 61]),
    ...each('lamp', [26, 44], [20, 54], [26, 33]),
    ...each('bin', [42, 46]),
    ...each('lamp', [36, 55], [41, 51], [41, 54], [17, 48], [28, 40], [43, 36]),
    ...each('flag', [29, 64], [36, 64]),
    ...each('bin', [39, 57]),
    ...each('flag', [44, 34]),
    ...each('pennants', [33, 53], [23, 61], [32, 48], [35, 59], [24, 42], [38, 25], [20, 59], [34, 53], [15, 56]),
    ...each('bin', [35, 41]),
    ...each('bunch', [30, 61], [34, 62], [18, 52], [31, 45], [45, 64], [11, 56]),
    ...each('bench', [30, 45], [31, 47], [34, 55], [35, 44], [30, 56], [50, 65], [17, 52]),
    ...each('bin', [23, 38], [34, 48], [30, 44], [39, 53], [27, 41], [28, 57], [50, 60], [26, 40]),
    ...each('drinks', [31, 44], [26, 56]),
    ...each('bin', [37, 30], [23, 58], [28, 23]),
    ...each('tulip', [38, 59], [35, 53], [45, 57], [25, 53], [45, 56], [29, 49], [23, 54], [31, 59], [27, 46]),
    ...each('rose', [22, 34], [24, 40], [45, 39]),
    ...each('planter', [22, 51], [47, 35]),
    ...each('bin', [41, 39]),
    ...each('planter', [40, 42], [40, 65], [27, 59]),
    ...each('pinwheel', [24, 61], [45, 67], [13, 58]),
    ...each('lights', [15, 60]),
    ...each('bin', [20, 54]),
    ...each('lights', [35, 41]),
    ...each('tree', [25, 46], [22, 58], [58, 65], [25, 43]),
    ...each('pink', [32, 39]),
    ...each('bin', [37, 55]),
    ...each('pink', [16, 45], [43, 55]),
    ...each('tree2', [21, 60], [47, 64], [29, 40], [43, 38]),
    ...each('willow', [26, 51], [28, 39]),
    ...each('sun', [27, 57], [46, 61], [12, 58]),
    ...each('bush', [25, 48], [53, 59], [10, 59], [44, 54], [30, 35]),
  ];
}
