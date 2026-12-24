/**
 * @file The save, kept in the browser under one key with a backup copy.
 * The only file that touches `localStorage`.
 * The other Pip games live on the same origin: only the two keys below are ever
 * read or written, and storage is never cleared.
 *
 * What a save holds is in `save-shape.js`, how the parks of the photos are written small in `save-text.js`.
 * A save that a newer version of the game wrote is never written over.
 */

import { ISLANDS, VERSION, isObject, sanitize } from './save-shape.js';
import { packAlbums, unpackAlbums } from './save-text.js';

export { ISLANDS, MOST_PHOTOS } from './save-shape.js';

const KEY = 'pip-sunfair.v1';
const BACKUP_KEY = 'pip-sunfair.v1.backup';
/** In every copy, and part of its checksum: a copy of another Pip game is refused here, and ours there. */
const GAME = 'pips-sunfair';
/** The most characters under the key: all Pip games share about 5 MB, and this one is stored twice. */
const LONGEST_SAVE = 290_000;

/** @typedef {import('../contracts.js').Save} Save */

/** A save that could not be written, so that export still holds this visit's progress. */
let unwritten = null;

/** FNV-1a. It notices a half-written or damaged save; it is not for security. */
function checksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

const seal = (data) => checksum(`${GAME}:${JSON.stringify(data)}`);

/** More than a photo takes: so many characters too many, so many photos go at a time. */
const PHOTO_AT_MOST = 8000;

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
    fullest.album.shift();
    dropped = true;
  }
  return dropped;
}

/** The last texts that were read or written: checking and unpacking 300 KB is not done twice. */
const opened = new Map();

/** @param {string} text @param {{ data: object|null, newer: boolean }} found */
function remember(text, found) {
  if (opened.size >= 3) opened.delete(opened.keys().next().value);
  opened.set(text, found);
}

function envelope(save) {
  const clean = sanitize(save);
  for (;;) {
    const data = packAlbums(clean);
    const text = JSON.stringify({ game: GAME, version: VERSION, checksum: seal(data), data });
    const over = text.length - LONGEST_SAVE;
    // Only photos of parks with nothing in common get this far: the oldest go, the parks stay.
    if (over <= 0 || !dropPhotos(clean, Math.ceil(over / PHOTO_AT_MOST))) {
      remember(text, { data: clean, newer: false });
      return text;
    }
  }
}

/** @returns {{ data: object|null, newer: boolean }} `data` is null when the text cannot be trusted */
function open(text) {
  const known = opened.get(text);
  if (known) return known;
  let found = { data: null, newer: false };
  try {
    const parsed = JSON.parse(text);
    if (isObject(parsed) && parsed.game === GAME) {
      if (parsed.version > VERSION) found = { data: null, newer: true };
      else if (parsed.version === VERSION && isObject(parsed.data) && parsed.checksum === seal(parsed.data)) {
        found = { data: unpackAlbums(parsed.data), newer: false };
      }
    }
  } catch {
    // Half a text, or no text of ours.
  }
  remember(text, found);
  return found;
}

/** @returns {Save|null} null when the text cannot be trusted. */
function parse(text) {
  if (typeof text !== 'string' || text === '') return null;
  const { data } = open(text);
  return data ? sanitize(data) : null;
}

const isNewer = (text) => typeof text === 'string' && text !== '' && open(text).newer;

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** The save, else the backup, else a fresh one. Never throws and never writes. */
export function loadStore() {
  return parse(read(KEY)) ?? parse(read(BACKUP_KEY)) ?? sanitize({});
}

/**
 * What is under the save's key right now, which another tab may have written.
 *
 * @returns {{ text: string|null, save: Save|null }} the text, to notice a change,
 *   and what it says; `save` is null when it cannot be trusted
 */
export function readStored() {
  const text = read(KEY);
  return { text, save: parse(text) };
}

/** A newer version of the game saved here, so this one only reads. */
export const newerSave = () => isNewer(read(KEY));

/** Call `onWrite` when another tab may have stored a save. */
export function watchStore(onWrite) {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) onWrite();
  });
  // A page that comes back from the browser's page cache heard nothing while away.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) onWrite();
  });
}

/**
 * The previous save becomes the backup, but only when it is sound, so a damaged
 * save never replaces a good backup.
 *
 * @returns {boolean} false when it was not stored: the browser would not, or a newer save is there
 */
export function saveStore(save) {
  const text = envelope(save);
  try {
    const previous = window.localStorage.getItem(KEY);
    if (isNewer(previous)) {
      unwritten = save;
      return false;
    }
    if (parse(previous)) {
      try {
        window.localStorage.setItem(BACKUP_KEY, previous);
      } catch {
        // No room for the backup: the save itself matters more.
      }
    }
    window.localStorage.setItem(KEY, text);
    unwritten = null;
    return true;
  } catch {
    unwritten = save;
    return false;
  }
}

/**
 * False when this browser does not keep the progress: the last write failed, a
 * write fails now, or a newer save is in the way. The write puts back what is
 * there, so it changes nothing. With no save under the key it stores what
 * `loadStore()` gives: an empty one there would hide the backup.
 */
export function storageWorks() {
  if (unwritten || newerSave()) return false;
  try {
    window.localStorage.setItem(KEY, window.localStorage.getItem(KEY) ?? envelope(loadStore()));
    return true;
  } catch {
    return false;
  }
}

/** Text that an adult can keep, and give to `importSave()` later. */
export function exportSave(save = unwritten ?? loadStore()) {
  return envelope(save);
}

/**
 * Crash reports need a yes on this device, so an import never switches them on.
 *
 * @returns {{ status: 'ok', save: Save } | { status: 'invalid'|'storage_failed' }}
 *   `invalid`: the text is not a copy of this game. `storage_failed`: it is, but
 *   it could not be stored, so nothing changes
 */
export function importSave(text) {
  const imported = parse(text);
  if (!imported) return { status: 'invalid' };
  const save = { ...imported, crashReports: imported.crashReports && loadStore().crashReports };
  const before = unwritten;
  if (saveStore(save)) return { status: 'ok', save };
  // The copy that was refused is not this visit's progress.
  unwritten = before;
  return { status: 'storage_failed' };
}

/** The parks are gone; the grown-up's choices and today's play time stay. */
export function resetProgress(save) {
  const next = { ...save, islands: Array(ISLANDS).fill(null), last: 0 };
  saveStore(next);
  return next;
}

/**
 * The photos that the save or its backup still names, so that no other picture has to be kept.
 *
 * @returns {Set<string>|null} null when the save cannot be read: then nothing may be thrown away
 */
export function photoIds() {
  const current = parse(read(KEY));
  if (!current) return null;
  const saves = [current, parse(read(BACKUP_KEY))];
  return new Set(saves.flatMap((save) => (save ? save.islands : []))
    .flatMap((island) => island?.album.map((photo) => photo.id) ?? []));
}
