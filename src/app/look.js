/**
 * @file A park to look at, at the address with `#look` at its end: twelve rides, stalls and green from a list. It is
 * built by the rules of the game, nothing of it is saved, and it goes when the first day is there (package D1).
 */
import { createPark, newState } from '../core/park/index.js';
import { AREAS, RIDES } from '../shared/catalog/index.js';

/** Where the look begins: the tile in the middle and the tick of the sun. */
export const LOOK_AT = Object.freeze({ x: 33, y: 46, tick: 240 });

const RIDES_AT = /** @type {[string, number, number][]} */ ([
  ['carousel', 28, 52], ['caterpillar-train', 39, 52], ['teacups', 24, 58], ['giraffe-slide', 39, 59], ['sunflower-wheel', 25, 37],
  ['swan-pond', 41, 41], ['teacups', 40, 37], ['carousel', 25, 23], ['swan-pond', 50, 41], ['caterpillar-train', 21, 44],
  ['giraffe-slide', 35, 23], ['sunflower-wheel', 39, 31], ['swan-pond', 24, 30], ['carousel', 40, 58],
]);
const THINGS_AT = /** @type {[string, number, number][]} */ ([
  ['chips', 26, 23], ['chips', 43, 59], ['chips', 26, 23], ['chips', 43, 59],
  ['icecream', 28, 60], ['chips', 38, 36], ['icecream', 26, 62], ['chips', 38, 40], ['icecream', 42, 53], ['toilet', 44, 42],
  ['icecream', 22, 46], ['chips', 28, 39], ['bin', 37, 39], ['bin', 28, 54], ['toilet', 35, 38], ['chips', 29, 38],
  ['chips', 37, 46], ['bin', 36, 55], ['icecream', 24, 28], ['icecream', 36, 27], ['icecream', 31, 46], ['chips', 33, 50],
  ['chips', 30, 57], ['icecream', 34, 57], ['icecream', 35, 44], ['chips', 30, 43], ['chips', 27, 34], ['bin', 33, 46],
  ['bin', 26, 40], ['bench', 30, 47], ['bench', 35, 50],
  ['parasol', 34, 44], ['lamp', 30, 55], ['lamp', 34, 58], ['tree', 27, 46], ['tree2', 36, 47], ['pink', 29, 34],
  ['bush', 36, 58], ['tulip', 31, 58], ['tulip', 34, 40], ['sun', 30, 41],
]);

/**
 * @param {import('../contracts.js').Face} [face] the way everything looks; without it the park chooses, as for a child
 * @returns {import('../contracts.js').Park}
 */
export function lookPark(face) {
  const state = newState('home');
  state.open = AREAS.map((area) => area.name).filter((name) => name === 'meadow' || name === 'garden');
  state.cart = 40;
  state.known = Object.values(RIDES).filter((spec) => !spec.giant).map((spec) => spec.kind);
  // An early day of the park, on which visitors only get hungry: few balloons take the eye from the park.
  state.day = 2;
  const park = createPark(state);
  for (const [kind, x, y] of RIDES_AT) park.ask({ do: 'ride', kind, x, y, face }, 0);
  for (const [kind, x, y] of THINGS_AT) park.ask({ do: 'thing', kind, x, y, face }, 0);
  return park;
}
