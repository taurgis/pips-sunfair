/**
 * @file The save as it is now, and what has to hear about a change: pips-engine's, with the islands of this game
 * on top. Only this file stores it (`platform/store.js` itself writes a reset and an import).
 */

import { createState as createSaveState } from 'pips-engine/app/state.js';
import { tidyPictures } from '../platform/pictures.js';
import { loadStore, photoIds, readStored, saveStore, watchStore } from '../platform/store.js';
import { connectCrashReports } from './crash.js';
import { NEW_ISLAND, mergeIsland, mergeSaves } from './merge-saves.js';
import { CARD_PICTURES, PARK_PICTURES } from './park-picture.js';
import { applyPreferences } from './preferences.js';

/**
 * @param {Parameters<typeof applyPreferences>[2]} parts
 * @param {{ onApplied(save: Object): void, onCrash(): void, onTakenOver?(): void }} hooks
 *   `onCrash` runs once, when the game crashed while reports are off.
 *   `onTakenOver` runs after `onApplied` when another tab's save came in
 */
export function createState(parts, { onApplied, onCrash, onTakenOver }) {
  const state = createSaveState({
    store: { loadStore, readStored, saveStore, watchStore },
    merge: mergeSaves,
    prefer: (save, previous) => applyPreferences(save, previous, parts),
    crash: (save) => connectCrashReports(save, onCrash),
    onApplied,
    onTakenOver,
  });
  // Pictures that no photo names any more are thrown away, once a visit; those of the parks stay.
  tidyPictures(() => {
    const ids = photoIds();
    for (const name of [...PARK_PICTURES, ...CARD_PICTURES]) ids?.add(name);
    return ids;
  });

  return Object.assign(state, {
    /**
     * Store the park of an island and what goes with it. What another tab stored meanwhile is kept: its
     * other islands, and of this one its photos and whatever was not changed here.
     *
     * @param {number} n which of the three
     * @param {Partial<import('../contracts.js').IslandSave>
     *   |((now: import('../contracts.js').IslandSave|null) => Partial<import('../contracts.js').IslandSave>)} what
     *   a new island needs `park`. A function is asked with the island as it is stored at this moment
     */
    island(n, what) {
      const before = state.save.islands[n];
      const tookOver = state.fresh();
      const now = state.save.islands[n];
      const patch = typeof what === 'function' ? what(now) : what;
      const changed = tookOver && now
        ? mergeIsland(before, { ...NEW_ISLAND, ...before, ...patch }, now)
        : { ...NEW_ISLAND, ...now, ...patch };
      state.change({ islands: state.save.islands.map((island, i) => (i === n ? changed : island)), last: n });
    },
  });
}
