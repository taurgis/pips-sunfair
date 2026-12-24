/**
 * @file The gifts (docs/onboarding.md section 3): rides of which there is one on an island (`RideSpec.once`). A gift
 * comes into `known` on its own morning, not with its area, and takes no place on the cart.
 */
import { RIDES } from '../../shared/catalog/index.js';

/**
 * When each comes: from this day on, and for some only once their area was open before that morning. In the order in
 * which they are given: at most one on a morning.
 */
const GIFTS = /** @type {const} */ ([
  { kind: 'sun-clock', day: 3 },
  { kind: 'moonflower', day: 4, area: 'garden' },
]);

/**
 * The gift of this morning, if one is due: `state.day` is already the new day. A kind that this version does not have
 * is left for a later one. A park that was saved without gifts gets them on the mornings after.
 * @param {import('../../contracts.js').ParkState} state
 * @param {import('../../contracts.js').AreaName[]} open the areas that were open before this morning
 * @param {(kind: string) => boolean} [there] whether this version has that ride
 */
export function giveGift(state, open, there = (kind) => RIDES[kind] !== undefined) {
  const due = GIFTS.find((gift) => there(gift.kind) && !state.known.includes(gift.kind) && state.day >= gift.day
    && (!('area' in gift) || open.includes(gift.area)));
  if (due) state.known.push(due.kind);
}
