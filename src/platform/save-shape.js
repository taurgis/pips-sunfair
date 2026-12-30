/**
 * @file What a save holds. Any value in, a complete and safe save out: a bad field falls back on its own.
 * A field that a later version of the game added is kept and written back, so that an older version that
 * is still open somewhere never throws it away (docs/architecture.md section 6).
 */

import { cleanLog } from 'pips-engine/platform/play-log.js';
import { LOCALE_IDS } from '../i18n/index.js';
import { BEGINNINGS, fieldsOf } from '../shared/beginnings.js';
import { BREAK_CHOICES, LIMIT_CHOICES } from '../shared/play-time.js';
import { DEFAULT_VOLUMES, QUALITY_CHOICES } from '../shared/settings.js';

/** Never raise it on its own: docs/architecture.md, "The save". */
export const VERSION = 1;
export const ISLANDS = 3;
export const MOST_PHOTOS = 30;
/** Far above a full park (6 KB), so that a newer one is not cut off. */
export const LONGEST_PARK = 100_000;
/** The name of an idea, a guest or a field. Any such name is kept, also one of a newer version. */
const NAME = /^[a-z][a-zA-Z0-9_-]{0,23}$/;
const HIGHEST_COUNT = 9;
/** What a later version added stays small: so many fields, each so many characters. */
const MOST_LATER = 32;
const LONGEST_LATER = 10_000;

/** @typedef {import('../contracts.js').Save} Save */

export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

const count = (value, max) => (Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0);

/** A park as `packPark` wrote it. It is never cut: half a park is none. */
const parkText = (value) => (typeof value === 'string' && value !== '' && value.length <= LONGEST_PARK ? value : null);

/**
 * `clean`, and beside it whatever else `raw` holds. `known` names the fields that this version reads but
 * left out of `clean` because they were wrong.
 *
 * @template {Record<string, any>} T
 * @param {Record<string, any>} raw @param {T} clean @param {string[]} [known]
 * @returns {T}
 */
function withLater(raw, clean, known = []) {
  let kept = 0;
  const later = {};
  for (const [name, value] of Object.entries(raw)) {
    if (Object.prototype.hasOwnProperty.call(clean, name)) continue;
    if (kept >= MOST_LATER || !NAME.test(name) || known.includes(name)) continue;
    const text = JSON.stringify(value);
    if (text === undefined || text.length > LONGEST_LATER) continue;
    later[name] = JSON.parse(text);
    kept += 1;
  }
  return { ...later, ...clean };
}

function mix(input) {
  const raw = isObject(input) ? input : {};
  const out = /** @type {Record<string, number>} */ ({});
  for (const [name, fallback] of Object.entries(DEFAULT_VOLUMES)) {
    out[name] = Number.isFinite(raw[name]) ? Math.max(0, Math.min(1, raw[name])) : fallback;
  }
  return withLater(raw, out);
}

function parental(input) {
  const raw = isObject(input) ? input : {};
  return withLater(raw, {
    limitMin: LIMIT_CHOICES.includes(raw.limitMin) ? raw.limitMin : 0,
    breakEvery: BREAK_CHOICES.includes(raw.breakEvery) ? raw.breakEvery : 0,
  });
}

function playToday(input) {
  const raw = isObject(input) ? input : {};
  return withLater(raw, {
    day: isDay(raw.day) ? raw.day : '',
    seconds: count(raw.seconds, 86400),
    bonus: count(raw.bonus, 1440),
    days: count(raw.days, 9999),
    sinceBreak: count(raw.sinceBreak, 9999),
  });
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
  return withLater(raw, { x: number(raw.x, 32), y: number(raw.y, 32), zoom: number(raw.zoom, 0.5) });
}

/** A photo, or null when it could not lead back to its moment. */
function photo(input) {
  if (!isObject(input) || typeof input.id !== 'string' || !input.id || input.id.length > 40 || !parkText(input.park)) return null;
  const out = { id: input.id, day: count(input.day, 99999), t: count(input.t, 1200), camera: camera(input.camera), park: input.park };
  if (Number.isInteger(input.visitor) && input.visitor >= 0) out.visitor = input.visitor;
  if (typeof input.guest === 'string' && NAME.test(input.guest)) out.guest = input.guest;
  if (input.side === 1 || input.side === 2 || input.side === 3) out.side = input.side;
  return withLater(input, out, ['visitor', 'guest', 'side']);
}

/** Where the sun stood over a park, to the tick; left out at eight in the morning, and when it is nonsense. */
const standing = (input, name) => (count(input[name], 1200) ? { [name]: count(input[name], 1200) } : {});

/** Parks that are put by until they can be read, and what stood in their place (app/islands.js). */
const PUT_BY = ['unread', 'spare', 'freeUnread', 'freeSpare'];
const putBy = (input) => Object.fromEntries(PUT_BY.filter((name) => parkText(input[name])).map((name) => [name, input[name]]));

/**
 * The parks of the beginnings (TP1), with their sun and what is put by. A park that was begun anew stands as null:
 * another tab has to hear of it (app/merge-saves.js). Left out of an island that never had one.
 */
function beginnings(input) {
  const out = /** @type {Record<string, any>} */ ({});
  const names = [];
  for (const at of BEGINNINGS.map(fieldsOf)) {
    names.push(at.park, at.sun, at.unread, at.spare);
    for (const field of [at.park, at.unread, at.spare]) if (Object.prototype.hasOwnProperty.call(input, field)) out[field] = parkText(input[field]);
    Object.assign(out, standing(input, at.sun));
  }
  return { out, names };
}

/** @returns {import('../contracts.js').IslandSave|null} null: this island is still empty */
function island(input) {
  if (!isObject(input)) return null;
  // A park that cannot be read gives way to the one of that morning: an island is never lost for one bad field.
  const park = parkText(input.park) ?? parkText(input.yesterday);
  if (!park) return null;
  const album = Array.isArray(input.album) ? input.album.map(photo).filter(Boolean) : [];
  const cards = beginnings(input);
  return withLater(input, {
    park,
    yesterday: parkText(input.yesterday),
    free: parkText(input.free),
    album: album.slice(-MOST_PHOTOS),
    help: counts(input.help),
    guests: counts(input.guests),
    face: count(input.face, 99),
    ...standing(input, 'sun'),
    ...standing(input, 'freeSun'),
    // The last day on which this island was played, to welcome a child back after a pause.
    ...(isDay(input.played) ? { played: input.played } : {}),
    ...putBy(input),
    ...cards.out,
  }, ['sun', 'freeSun', 'played', ...PUT_BY, ...cards.names]);
}

/** @returns {Save} a new object each time, so that nobody changes another's */
export function sanitize(input) {
  const raw = isObject(input) ? input : {};
  const islands = Array.isArray(raw.islands) ? raw.islands : [];
  const chosen = raw.localeChosen === true && LOCALE_IDS.includes(raw.locale);
  return withLater(raw, {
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
    balloons: raw.balloons !== false,
    freeBalloons: raw.freeBalloons === true,
    parental: parental(raw.parental),
    playToday: playToday(raw.playToday),
    playLog: cleanLog(raw.playLog),
    crashReports: raw.crashReports === true,
    crashPromptDismissed: raw.crashPromptDismissed === true,
  });
}
