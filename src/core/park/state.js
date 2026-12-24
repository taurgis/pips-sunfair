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
  return island === 'free' ? everything(state) : state;
}

/**
 * The free island has everything: every ride there is, every area of this version with its giant awake, and no cart.
 * Also given to one that was saved before a ride or an area came. Only what was under clouds gets something new.
 * @param {import('../../contracts.js').ParkState} state
 */
export function everything(state) {
  state.cart = 0;
  const rides = Object.values(RIDES).filter((spec) => !spec.giant).map((spec) => spec.kind);
  state.known = [...new Set([...state.known, ...rides])];
  const world = worldOf(state.island);
  for (const area of VERSION_AREAS) if (!state.open.includes(area)) openArea(state, world, area, 0, nextId(state));
  return state;
}
