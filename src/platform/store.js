/**
 * @file The save: under which key, and what differs for a fair. The storage itself, with its backup copy,
 * export and restore, is the engine's (`pips-engine/platform/store.js`).
 * The other Pip games live on the same origin: only the key below and its backup are ever read or
 * written, and storage is never cleared.
 *
 * What a save holds is in `save-shape.js`, how the parks of the photos are written small in `save-text.js`.
 * A save that a newer version of the game wrote is never written over.
 */

import { createStore } from 'pips-engine/platform/store.js';
import { ISLANDS, VERSION, sanitize } from './save-shape.js';
import { packAlbums, unpackAlbums } from './save-text.js';

export { ISLANDS, MOST_PHOTOS } from './save-shape.js';

const KEY = 'pip-sunfair.v1';
/** In every copy, and part of its checksum: a copy of another Pip game is refused here, and ours there. */
const GAME = 'pips-sunfair';
/** The most characters under the key: all Pip games share about 5 MB, and this one is stored twice. */
const LONGEST_SAVE = 290_000;

/** @typedef {import('../contracts.js').Save} Save */

/** More than a photo takes: so many characters too many, so many photos go at a time. */
const PHOTO_AT_MOST = 8000;
/** The photos that the last writing left out: the island and the photo. */
let left = /** @type {{ island: number, id: string }[]} */ ([]);

/**
 * Takes the oldest photos, each time of the island that has the most.
 *
 * @param {Save} save @param {number} many @returns {boolean} false when there was none left
 */
function dropPhotos(save, many) {
  let dropped = false;
  for (let n = 0; n < many; n += 1) {
    const [fullest] = save.islands.filter((island) => island?.album.length)
      .sort((a, b) => b.album.length - a.album.length);
    if (!fullest) break;
    left.push({ island: save.islands.indexOf(fullest), id: fullest.album.shift().id });
    dropped = true;
  }
  return dropped;
}

const store = createStore({
  key: KEY,
  game: GAME,
  version: VERSION,
  sanitize,
  // The parks are gone; the grown-up's choices and today's play time stay.
  fresh: () => ({ islands: Array(ISLANDS).fill(null), last: 0, playLog: {} }),
  pack: packAlbums,
  unpack: unpackAlbums,
  // Only photos of parks with nothing in common get this far: the oldest go, the parks stay.
  longest: LONGEST_SAVE,
  shorten: (save, over) => dropPhotos(save, Math.ceil(over / PHOTO_AT_MOST)),
  keepNewer: true,
  // Checking and unpacking 300 KB is not done twice.
  remember: 3,
});

/** What the game does with its save: `pips-engine/platform/store.js` says what each does. */
export const {
  loadStore, readStored, watchStore, newerSave, storageWorks, exportSave, importSave, resetProgress,
} = store;

/**
 * The engine's, and when photos had to go to make it fit, they go from the save in hand too: the album then
 * shows what is kept, not photos that are gone at the next visit.
 *
 * @param {Save} save @returns {boolean} false when it was not stored
 */
export function saveStore(save) {
  left = [];
  if (!store.saveStore(save)) return false;
  for (const { island, id } of left) {
    const at = save.islands[island];
    if (at) at.album = at.album.filter((photo) => photo.id !== id);
  }
  return true;
}

/**
 * The photos that the save or its backup still names, so that no other picture has to be kept.
 *
 * @returns {Set<string>|null} null when the save cannot be read: then nothing may be thrown away
 */
export function photoIds() {
  const [now, backup] = store.readBoth();
  if (!now) return null;
  return new Set([now, backup].flatMap((save) => (save ? save.islands : []))
    .flatMap((island) => island?.album.map((photo) => photo.id) ?? []));
}
