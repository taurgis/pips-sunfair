/**
 * @file Two tabs, one save. What another tab stored is taken over whole; only
 * what this tab changed and has not stored yet is laid on top of it.
 */

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** An island that was not there yet: the same as `state.island()` starts one with. */
export const NEW_ISLAND = Object.freeze({
  park: '', yesterday: null, free: null, album: Object.freeze([]), help: Object.freeze({}), guests: Object.freeze({}), face: 0,
});
const NOTHING = Object.freeze({ seconds: 0, bonus: 0, days: 0, sinceBreak: 0 });

/** Today's counters: what both tabs counted adds up. */
function mergeToday(base, ours, theirs) {
  // Days are YYYY-MM-DD, so a later day sorts later.
  if (ours.day !== theirs.day) return ours.day > theirs.day ? ours : theirs;
  const from = base.day === ours.day ? base : NOTHING;
  const sum = (name) => theirs[name] + Math.max(0, ours[name] - from[name]);
  return {
    day: ours.day,
    seconds: sum('seconds'),
    bonus: sum('bonus'),
    days: sum('days'),
    // It goes back to 0 when a break reminder is given.
    sinceBreak: ours.sinceBreak < from.sinceBreak ? ours.sinceBreak : sum('sinceBreak'),
  };
}

/** The photos of both: what either took is there, what this tab threw away stays away. */
function mergeAlbum(base, ours, theirs) {
  const ids = (list) => new Set(list.map((photo) => photo.id));
  const [before, here, there] = [ids(base), ids(ours), ids(theirs)];
  const kept = theirs.filter((photo) => here.has(photo.id) || !before.has(photo.id));
  return [...kept, ...ours.filter((photo) => !before.has(photo.id) && !there.has(photo.id))].slice(-30);
}

/** Counts by name, such as the wishes that came true: each name that changed here lies on top. */
function mergeCounts(base = {}, ours = {}, theirs = {}) {
  const merged = { ...theirs };
  for (const [name, value] of Object.entries(ours)) {
    if (value !== base[name]) merged[name] = value;
  }
  return merged;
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
 * @param {Record<string, any>} base the save as this tab last read or wrote it
 * @param {Record<string, any>} ours the save in this tab
 * @param {Record<string, any>} theirs the save that another tab stored since
 * @returns {any} the save to go on with
 */
export function mergeSaves(base, ours, theirs) {
  const merged = { ...theirs };
  for (const [field, value] of Object.entries(ours)) {
    if (!same(value, base[field])) merged[field] = value;
  }
  merged.islands = theirs.islands.map((island, n) => mergeIsland(base.islands[n], ours.islands[n], island));
  if (!same(ours.playToday, base.playToday)) merged.playToday = mergeToday(base.playToday, ours.playToday, theirs.playToday);
  return merged;
}
