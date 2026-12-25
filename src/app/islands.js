/**
 * @file The three islands, each with its free one: from the save to a park and back.
 *
 * A child's park is never lost. A park that cannot be read, because a newer version of the game saved it or because
 * something went wrong, is never written over: it moves to `unread` (`freeUnread`) before anything else takes its
 * place, and comes back by itself once it can be read. What stood there meanwhile is kept too, in `spare`
 * (`freeSpare`). When there is no room left to move it to, that island is not saved and the text stays where it is.
 *
 * Beside the free island stand the parks of the beginnings (TP1), each a card of its own with the same three places.
 * One that nobody changed takes no room. Beginning one anew moves what stood there to its `spare`.
 */
import { createPark, everything, newState, packPark, readPark } from '../core/park/index.js';
import { BEGINNINGS, fieldsOf } from '../shared/beginnings.js';
import { startState, untouched } from './beginnings/index.js';

/** Where an island keeps its park of the game; the others are in shared/beginnings.js, one for each card. */
const HOME = /** @type {const} */ ({ park: 'park', unread: 'unread', spare: 'spare' });
const placeOf = (free, beginning) => (free ? fieldsOf(beginning) : HOME);

/** Texts that are known to be readable, so that a save does not read the same park again. */
const good = new Set();
function readable(text) {
  if (good.has(text)) return true;
  if (!readPark(text)) return false;
  if (good.size >= 12) good.clear();
  good.add(text);
  return true;
}

/**
 * The free island opens after the first evening (docs/design.md section 4). One that was visited stays open, and so
 * does one beside a park that cannot be read: that is no first park.
 * @param {import('../contracts.js').IslandSave|null} island
 * @returns {'new'|'seen'|null} 'new': open and not visited yet
 */
export function freeOpen(island) {
  if (!island) return null;
  const kept = [null, ...BEGINNINGS].map(fieldsOf).some((at) => island[at.park] || island[at.unread] || island[at.spare]);
  if (kept) return 'seen';
  if (island.yesterday) return 'new';
  const park = readPark(island.park);
  return !park || park.day > 1 || park.hearts > 0 ? 'new' : null;
}

/**
 * What to store of a park. Whatever stands there now and cannot be read goes somewhere safe first.
 *
 * @param {Partial<import('../contracts.js').IslandSave>|null|undefined} stored the island as it is in the save now
 * @param {ReturnType<typeof placeOf>} at @param {string} text the park as it is now
 * @param {boolean} returned this park is the one that waited in `unread`
 * @returns {Partial<import('../contracts.js').IslandSave>}
 */
function put(stored, at, text, returned) {
  const old = stored?.[at.park];
  if (returned) {
    const beside = old && old !== text && old !== stored[at.unread] && readable(old) ? { [at.spare]: old } : {};
    return { [at.park]: text, [at.unread]: null, ...beside };
  }
  if (!old || old === text || readable(old)) return { [at.park]: text };
  const room = [at.unread, at.spare].find((name) => !stored[name] || stored[name] === old);
  return room ? { [at.park]: text, [room]: old } : {};
}

/** Whether this text is a park with nothing built on it since its card was begun. */
function bare(text, name) {
  const park = readPark(text);
  return Boolean(park) && untouched(everything(park), name);
}

/** @param {() => ReturnType<typeof import('./state.js').createState>} state */
export function createIslands(state) {
  /** The park that was on its way back when it was loaded: the next save takes it out of `unread`. */
  let returning = null;

  /** The text that waited and can be read now, when the one that stood in can be put by. */
  function waiting(stored, at) {
    const text = stored?.[at.unread];
    if (!text || !readable(text)) return null;
    const now = stored[at.park];
    return stored[at.spare] && now && now !== text && readable(now) ? null : text;
  }

  return {
    /**
     * @param {number} n which of the three
     * @param {boolean} free its free island
     * @param {import('../contracts.js').Beginning|null} [beginning] the card that was picked there; none for the empty island
     * @returns {import('../contracts.js').Park}
     */
    load(n, free, beginning = null) {
      const stored = state().save.islands[n];
      const at = placeOf(free, beginning);
      const back = waiting(stored, at);
      returning = back ? { at: `${n} ${at.park}`, text: back } : null;
      const text = back ?? stored?.[at.park];
      const read = text ? readPark(text) : null;
      // The park of the game has this morning's to fall back on.
      const before = !read && !free && stored?.yesterday ? readPark(stored.yesterday) : null;
      const park = read ?? before ?? (free ? startState(beginning) : newState('home'));
      return createPark(free ? everything(park) : park);
    },
    /**
     * @param {number} n @param {boolean} free @param {import('../contracts.js').Park} park
     * @param {Partial<import('../contracts.js').IslandSave>} [extra] more of this island
     * @param {import('../contracts.js').Beginning|null} [beginning]
     */
    keep(n, free, park, extra = {}, beginning = null) {
      const text = packPark(park.state);
      good.add(text);
      const at = placeOf(free, beginning);
      const returned = returning?.at === `${n} ${at.park}` ? returning.text : null;
      returning = null;
      state().island(n, (stored) => {
        // An island is there from its park of the game, also when only its free island was visited.
        const first = !stored && free ? { park: packPark(newState('home')) } : {};
        // A beginning that nobody changed takes no room: the game has its recipe. Nor does its hour.
        if (free && beginning && !stored?.[at.park] && untouched(park.state, beginning)) {
          const { [fieldsOf(beginning).sun]: _, ...rest } = extra;
          return { ...first, ...rest };
        }
        return { ...first, ...put(stored, at, text, Boolean(returned) && stored?.[at.unread] === returned), ...extra };
      });
    },
    /**
     * A card of island `n`: whether a child built on it, and whether one that was begun anew can come back.
     * @param {number} n @param {import('../contracts.js').Beginning|null} name
     */
    card(n, name) {
      const stored = state().save.islands[n];
      const at = fieldsOf(name);
      const park = stored?.[at.park] ?? null;
      // One that cannot be read holds what a child built, too.
      const changed = Boolean(park) && !bare(park, name);
      const spare = stored?.[at.spare];
      return { changed, undo: !changed && Boolean(spare) && readable(spare) && !bare(spare, name) };
    },
    /**
     * Begin a card anew. The park that stood there goes to `spare`, over what was begun anew before.
     * @param {number} n @param {import('../contracts.js').Beginning|null} name
     */
    anew(n, name) {
      if (!this.card(n, name).changed) return;
      const at = fieldsOf(name);
      state().island(n, (stored) => {
        const [now, spare] = [stored?.[at.park], stored?.[at.spare]];
        // Nothing that cannot be read is moved or written over.
        return now && readable(now) && (!spare || readable(spare)) ? { [at.park]: null, [at.spare]: now } : {};
      });
    },
    /**
     * Bring back the park that was there before the card was begun anew.
     * @param {number} n @param {import('../contracts.js').Beginning|null} name
     */
    back(n, name) {
      if (!this.card(n, name).undo) return;
      const at = fieldsOf(name);
      state().island(n, (stored) => {
        const [now, spare] = [stored?.[at.park], stored?.[at.spare]];
        if (!spare || !readable(spare) || (now && !readable(now))) return {};
        return { [at.park]: spare, ...(now ? { [at.spare]: now } : {}) };
      });
    },
  };
}
