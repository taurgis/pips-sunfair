/**
 * @file Two tabs, one save. What another tab stored is taken over whole; only
 * what this tab changed and has not stored yet is laid on top of it.
 */

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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

/** One of the three islands. The park of the tab that changed it stands. */
function mergeIsland(base, ours, theirs) {
  if (same(ours, base)) return theirs;
  if (!ours || !theirs || !base || same(theirs, base)) return ours;
  const merged = { ...theirs };
  for (const [field, value] of Object.entries(ours)) {
    if (!same(value, base[field])) merged[field] = value;
  }
  merged.album = mergeAlbum(base.album, ours.album, theirs.album);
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
