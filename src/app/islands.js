/** @file The three islands, each with its free one: from the save to a park and back. */
import { createPark, newState, packPark, readPark } from '../core/park/index.js';

/** @param {() => ReturnType<typeof import('./state.js').createState>} state */
export function createIslands(state) {
  /** A saved park that could not be read. It is kept as yesterday's, never written over. */
  let rescued = null;

  return {
    /**
     * @param {number} n which of the three
     * @param {boolean} free its free island
     * @returns {import('../contracts.js').Park}
     */
    load(n, free) {
      const stored = state().save.islands[n];
      const text = free ? stored?.free : stored?.park;
      const read = text ? readPark(text) : null;
      rescued = text && !read && !free && !stored.yesterday ? text : null;
      const before = !read && !free && stored?.yesterday ? readPark(stored.yesterday) : null;
      return createPark(read ?? before ?? newState(free ? 'free' : 'home'));
    },
    /**
     * @param {number} n @param {boolean} free @param {import('../contracts.js').Park} park
     * @param {Partial<import('../contracts.js').IslandSave>} [extra] more of this island
     */
    keep(n, free, park, extra = {}) {
      const text = packPark(park.state);
      // An island is there from its park of the game, also when only its free island was visited.
      const first = !state().save.islands[n] && free ? { park: packPark(newState('home')) } : {};
      const bad = rescued ? { yesterday: rescued } : {};
      rescued = null;
      state().island(n, { ...first, ...bad, ...(free ? { free: text } : { park: text }), ...extra });
    },
  };
}
