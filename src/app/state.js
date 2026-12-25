/**
 * @file The save as it is now, and what has to hear about a change. Only this
 * file stores it (`platform/store.js` itself writes a reset and an import).
 * Another tab may store it too: its save is taken over, never written over.
 */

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
  let save = loadStore();
  /** What storage held when this tab last read or wrote it: the text, and the save. */
  let seen = readStored().text;
  let base = save;
  /** The save as the page, the sound and the board last got it. */
  let applied = null;
  /** Something was kept that is not stored yet. */
  let unstored = false;
  const crash = connectCrashReports(() => save, onCrash);

  function apply() {
    applyPreferences(save, applied, parts);
    applied = save;
    crash.apply();
    onApplied(save);
  }

  /** Note what storage holds now, after a write by this tab. */
  function written(fallback) {
    const stored = readStored();
    seen = stored.text;
    base = stored.save ?? fallback;
  }

  /** Take in what another tab has stored since. @returns {boolean} whether it did */
  function catchUp() {
    const stored = readStored();
    if (stored.text === seen || !stored.save) return false;
    save = mergeSaves(base, save, stored.save);
    seen = stored.text;
    base = stored.save;
    return true;
  }

  /** @returns {boolean} another tab's save came in on the way */
  function write() {
    const takenOver = catchUp();
    unstored = false;
    // A write that fails keeps `base`, so that a later merge still sees what is not stored.
    if (saveStore(save)) written(save);
    return takenOver;
  }

  function takeOver() {
    apply();
    onTakenOver?.();
  }

  /** Store these fields and apply them at once. */
  function change(patch) {
    save = { ...save, ...patch };
    if (write()) takeOver();
    else apply();
  }

  watchStore(() => {
    if (catchUp()) takeOver();
  });
  // Pictures that no photo names any more are thrown away, once a visit; those of the parks stay.
  tidyPictures(() => {
    const ids = photoIds();
    for (const name of [...PARK_PICTURES, ...CARD_PICTURES]) ids?.add(name);
    return ids;
  });

  return {
    get save() { return save; },
    apply,
    change,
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
      const before = save.islands[n];
      const tookOver = catchUp();
      if (tookOver) takeOver();
      const now = save.islands[n];
      const patch = typeof what === 'function' ? what(now) : what;
      const changed = tookOver && now
        ? mergeIsland(before, { ...NEW_ISLAND, ...before, ...patch }, now)
        : { ...NEW_ISLAND, ...now, ...patch };
      change({ islands: save.islands.map((island, i) => (i === n ? changed : island)), last: n });
    },
    /** Hold these fields until `store()`: for what changes often and shows nowhere by itself. */
    keep(patch) {
      save = { ...save, ...patch };
      unstored = true;
    },
    /** Write what was kept, if anything. */
    store() {
      if (unstored && write()) takeOver();
    },
    /** A save that the store has already written: reset or import. */
    replace(next) {
      save = next;
      unstored = false;
      written(next);
      apply();
    },
  };
}
