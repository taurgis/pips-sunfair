/** @file A new park. */
import { RIDES, VERSION_AREAS } from '../../shared/catalog/index.js';
import { worldOf } from '../world/index.js';
import { openArea } from './areas.js';
import { nextId } from './stays.js';

/** The rides of the cart on the first day, and how many it holds then. */
const FIRST_RIDES = ['carousel', 'caterpillar-train', 'teacups'];
const FIRST_CART = 3;

/** @returns {import('../../contracts.js').ParkState} */
export function newState(island = /** @type {import('../../contracts.js').IslandName} */ ('home')) {
  const state = /** @type {import('../../contracts.js').ParkState} */ ({
    island, day: 1, open: ['meadow'], rides: [], things: [], paths: new Map(),
    hearts: 0, counted: 0, cart: FIRST_CART, known: [...FIRST_RIDES], kind: 'plain', wishes: {},
  });
  if (island !== 'free') return state;
  // The free island has everything from the start: every area of this version, its giants awake, no cart.
  state.cart = 0;
  state.known = Object.values(RIDES).filter((spec) => !spec.giant).map((spec) => spec.kind);
  const world = worldOf(island);
  for (const area of VERSION_AREAS) openArea(state, world, area, 0, nextId(state));
  return state;
}
