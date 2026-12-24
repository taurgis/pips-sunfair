/**
 * @file The save, kept in the browser under one key with a backup copy.
 * The only file that touches browser storage.
 * The other Pip games live on the same origin: only the two keys below are ever
 * read or written, and storage is never cleared.
 *
 * A field that is not listed in `sanitize()` is not stored.
 */

import { LOCALE_IDS } from '../i18n/index.js';
import { BREAK_CHOICES, LIMIT_CHOICES } from '../shared/play-time.js';
import { DEFAULT_VOLUMES, QUALITY_CHOICES } from '../shared/settings.js';

const KEY = 'pip-sunfair.v1';
const BACKUP_KEY = 'pip-sunfair.v1.backup';
/** In every copy, and part of its checksum: a copy of another Pip game is refused here, and ours there. */
const GAME = 'pips-sunfair';
/** Never raise it on its own: docs/architecture.md, "The save". */
const VERSION = 1;
export const ISLANDS = 3;
export const MOST_PHOTOS = 30;
/** Far above a full park (6 KB), so that a newer one is not cut off. */
const LONGEST_PARK = 100_000;
/** The name of an idea or a guest. Any such name is kept, also one of a newer version. */
const NAME = /^[a-z][a-zA-Z0-9-]{0,23}$/;
const HIGHEST_COUNT = 9;

/** @typedef {import('../contracts.js').Save} Save */

/** A save that could not be written, so that export still holds this visit's progress. */
let unwritten = null;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const count = (value, max) => (Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0);

/** A park as `packPark` wrote it. It is never cut: half a park is none. */
const parkText = (value) => (typeof value === 'string' && value !== '' && value.length <= LONGEST_PARK ? value : null);

function mix(input) {
  const raw = isObject(input) ? input : {};
  const out = /** @type {Record<string, number>} */ ({});
  for (const [name, fallback] of Object.entries(DEFAULT_VOLUMES)) {
    out[name] = Number.isFinite(raw[name]) ? Math.max(0, Math.min(1, raw[name])) : fallback;
  }
  return out;
}

function parental(input) {
  const raw = isObject(input) ? input : {};
  return {
    limitMin: LIMIT_CHOICES.includes(raw.limitMin) ? raw.limitMin : 0,
    breakEvery: BREAK_CHOICES.includes(raw.breakEvery) ? raw.breakEvery : 0,
  };
}

function playToday(input) {
  const raw = isObject(input) ? input : {};
  return {
    day: typeof raw.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.day) ? raw.day : '',
    seconds: count(raw.seconds, 86400),
    bonus: count(raw.bonus, 1440),
    days: count(raw.days, 9999),
    sinceBreak: count(raw.sinceBreak, 9999),
  };
}

function counts(input) {
  const raw = isObject(input) ? input : {};
  return Object.fromEntries(Object.entries(raw)
    .filter(([name, times]) => NAME.test(name) && Number.isFinite(times))
    .map(([name, times]) => [name, count(times, HIGHEST_COUNT)]));
}

function camera(input) {
  const raw = isObject(input) ? input : {};
  const number = (value, fallback) => (Number.isFinite(value) ? value : fallback);
  return { x: number(raw.x, 32), y: number(raw.y, 32), zoom: number(raw.zoom, 0.5) };
}

/** A photo, or null when it could not lead back to its moment. */
function photo(input) {
  if (!isObject(input) || typeof input.id !== 'string' || !input.id || input.id.length > 40 || !parkText(input.park)) return null;
  const out = { id: input.id, day: count(input.day, 99999), t: count(input.t, 1200), camera: camera(input.camera), park: input.park };
  if (Number.isInteger(input.visitor) && input.visitor >= 0) out.visitor = input.visitor;
  if (typeof input.guest === 'string' && NAME.test(input.guest)) out.guest = input.guest;
  return out;
}

/** @returns {import('../contracts.js').IslandSave|null} null: this island is still empty */
function island(input) {
  if (!isObject(input) || !parkText(input.park)) return null;
  const album = Array.isArray(input.album) ? input.album.map(photo).filter(Boolean) : [];
  return {
    park: input.park,
    yesterday: parkText(input.yesterday),
    free: parkText(input.free),
    album: album.slice(-MOST_PHOTOS),
    help: counts(input.help),
    guests: counts(input.guests),
    face: count(input.face, 99),
  };
}

/** Any value in, a complete and safe save out. A bad field falls back on its own. @returns {Save} */
function sanitize(input) {
  const raw = isObject(input) ? input : {};
  const islands = Array.isArray(raw.islands) ? raw.islands : [];
  const chosen = raw.localeChosen === true && LOCALE_IDS.includes(raw.locale);
  return {
    version: VERSION,
    islands: Array.from({ length: ISLANDS }, (_, n) => island(islands[n])),
    last: count(raw.last, ISLANDS - 1),
    muted: raw.soundChosen === true ? raw.muted === true : true,
    soundChosen: raw.soundChosen === true,
    mix: mix(raw.mix),
    locale: chosen ? raw.locale : 'en',
    localeChosen: chosen,
    quality: QUALITY_CHOICES.includes(raw.quality) ? raw.quality : 'auto',
    calm: typeof raw.calm === 'boolean' ? raw.calm : null,
    readAloud: raw.readAloud !== false,
    leftHanded: raw.leftHanded === true,
    parental: parental(raw.parental),
    playToday: playToday(raw.playToday),
    crashReports: raw.crashReports === true,
    crashPromptDismissed: raw.crashPromptDismissed === true,
  };
}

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

function envelope(save) {
  const data = sanitize(save);
  return JSON.stringify({ game: GAME, version: VERSION, checksum: seal(data), data });
}

/** @returns {Save|null} null when the text cannot be trusted. */
function parse(text) {
  if (typeof text !== 'string' || text === '') return null;
  try {
    const parsed = JSON.parse(text);
    if (!isObject(parsed) || parsed.game !== GAME || parsed.version !== VERSION || !isObject(parsed.data)) return null;
    return parsed.checksum === seal(parsed.data) ? sanitize(parsed.data) : null;
  } catch {
    return null;
  }
}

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
 * @returns {boolean} false when the browser would not store it
 */
export function saveStore(save) {
  const text = envelope(save);
  try {
    const previous = window.localStorage.getItem(KEY);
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
 * False when this browser does not keep the progress: the last write failed, or
 * a write fails now. The write puts back what is there, so it changes nothing.
 * With no save under the key it stores what `loadStore()` gives: an empty one
 * there would hide the backup.
 */
export function storageWorks() {
  if (unwritten) return false;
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
 *   the browser would not store it, so nothing changes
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
