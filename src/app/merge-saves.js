/**
 * @file Two tabs, one save. What another tab stored is taken over whole; only
 * what this tab changed and has not stored yet is laid on top of it.
 */

import { createMerge, mergeCounts, same } from 'pips-engine/app/merge.js';
import { mergeLog } from 'pips-engine/platform/play-log.js';

/** An island that was not there yet: the same as `state.island()` starts one with. */
export const NEW_ISLAND = Object.freeze({
  park: '', yesterday: null, free: null, album: Object.freeze([]), help: Object.freeze({}), guests: Object.freeze({}), face: 0,
});

/** The photos of both: what either took is there, what this tab threw away stays away. */
function mergeAlbum(base, ours, theirs) {
  const ids = (list) => new Set(list.map((photo) => photo.id));
  const [before, here, there] = [ids(base), ids(ours), ids(theirs)];
  const kept = theirs.filter((photo) => here.has(photo.id) || !before.has(photo.id));
  return [...kept, ...ours.filter((photo) => !before.has(photo.id) && !there.has(photo.id))].slice(-30);
}

/**
 * One of the three islands. Each field that changed here stands, also one that this version does not know;
 * the photos of both stay.
 */
export function mergeIsland(base, ours, theirs) {
  if (same(ours, base)) return theirs;
  if (!ours || !theirs || same(theirs, base)) return ours;
  const from = base ?? NEW_ISLAND;
  const merged = { ...theirs };
  for (const [field, value] of Object.entries(ours)) {
    if (!same(value, from[field])) merged[field] = value;
  }
  merged.album = mergeAlbum(from.album, ours.album, theirs.album);
  merged.help = mergeCounts(from.help, ours.help, theirs.help);
  merged.guests = mergeCounts(from.guests, ours.guests, theirs.guests);
  return merged;
}

/**
 * The save that two tabs make: of each island what both did, and today's days in the park added up.
 *
 * @type {(base: Record<string, any>, ours: Record<string, any>, theirs: Record<string, any>) => any}
 *   the save as this tab last read or wrote it, the save in this tab, and the save that another tab stored since
 */
export const mergeSaves = createMerge({
  counts: 'days',
  fields: { islands: (base, ours, theirs) => theirs.map((island, n) => mergeIsland(base[n], ours[n], island)), playLog: mergeLog },
});
