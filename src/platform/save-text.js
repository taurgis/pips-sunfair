/**
 * @file The parks of the photos, written small. A photo keeps the park as it was, up to 6 KB, and there can
 * be ninety of them: written out they would take 540 KB, and the whole save has to stay under 300 KB.
 * Photos of one island hardly differ, so each park is stored as what it shares with the one before it.
 *
 * In the stored text such a photo has `d` in place of `park`: ordinary characters stand for themselves,
 * `~from:length;` copies from the park before and from what was written already (both in base 36), and
 * `~;` is a `~`.
 */

import { LONGEST_PARK, isObject } from './save-shape.js';

const MARK = '~';
/** A copy shorter than this costs more than it saves. */
const SHORTEST = 12;
const KEY = 8;
/** So many places of the same eight characters are tried. */
const TRIES = 8;
/** Enough for every photo of every island and a few more; then the memory starts again. */
const REMEMBERED = 200;

/** What was worked out already, so that a save does not do it again: park -> the park before and the result. */
const written = new Map();

function remember(park, before, d) {
  if (written.size >= REMEMBERED) written.clear();
  written.set(park, { before, d });
}

/** How far the text at `from` and at `at` agree, without the copy reaching what it writes. */
function agree(source, from, at) {
  let length = 0;
  const most = Math.min(source.length - at, at - from);
  while (length < most && source[from + length] === source[at + length]) length += 1;
  return length;
}

/** @param {string} park @param {string} before */
function shrink(park, before) {
  const source = before + park;
  const places = new Map();
  let listed = 0;
  /** Note every place up to `end`. */
  const note = (end) => {
    for (; listed < end && listed + KEY <= source.length; listed += 1) {
      const key = source.slice(listed, listed + KEY);
      const list = places.get(key);
      if (!list) places.set(key, [listed]);
      else if (list.push(listed) > TRIES) list.shift();
    }
  };
  let out = '';
  let at = before.length;
  /** Where the last copy would go on. After a small change the text often does, a little further. */
  let next = 0;
  let since = 0;
  while (at < source.length) {
    note(at);
    let best = 0;
    let from = 0;
    for (const candidate of [next + since, next, ...places.get(source.slice(at, at + KEY)) ?? []]) {
      if (candidate >= at) continue;
      const length = agree(source, candidate, at);
      if (length > best) {
        best = length;
        from = candidate;
      }
    }
    if (best >= SHORTEST) {
      out += `${MARK}${from.toString(36)}:${best.toString(36)};`;
      at += best;
      next = from + best;
      since = 0;
    } else {
      out += source[at] === MARK ? `${MARK};` : source[at];
      at += 1;
      since += 1;
    }
  }
  return out;
}

/** @returns {string|null} null when it does not fit the park before it */
function grow(d, before) {
  let source = before;
  const most = before.length + LONGEST_PARK;
  let i = 0;
  while (i < d.length) {
    const mark = d.indexOf(MARK, i);
    const end = mark < 0 ? d.length : mark;
    source += d.slice(i, end);
    if (mark < 0) break;
    const close = d.indexOf(';', mark);
    if (close < 0) return null;
    const [from, length] = d.slice(mark + 1, close).split(':').map((part) => Number.parseInt(part, 36));
    if (close === mark + 1) source += MARK;
    else if (from >= 0 && length > 0 && from + length <= source.length && source.length + length <= most) {
      source += source.slice(from, from + length);
    } else return null;
    i = close + 1;
  }
  return source.length <= most ? source.slice(before.length) : null;
}

/** `change` each photo of each island, in order, with the park of the photo before it. */
function eachPhoto(data, change) {
  if (!isObject(data) || !Array.isArray(data.islands)) return data;
  const islands = data.islands.map((island) => {
    if (!isObject(island) || !Array.isArray(island.album)) return island;
    let before = '';
    const album = island.album.map((photo) => {
      if (!isObject(photo)) return photo;
      const [out, park] = change(photo, before);
      before = park;
      return out;
    });
    return { ...island, album };
  });
  return { ...data, islands };
}

/** A save as it is stored. */
export function packAlbums(save) {
  return eachPhoto(save, (photo, before) => {
    const { park, ...rest } = photo;
    let known = written.get(park);
    if (known?.before !== before) {
      remember(park, before, shrink(park, before));
      known = written.get(park);
    }
    return [known.d.length < park.length ? { ...rest, d: known.d } : photo, park];
  });
}

/** Stored data back to a save; `sanitize()` drops a photo whose park could not be made. */
export function unpackAlbums(data) {
  return eachPhoto(data, (photo, before) => {
    if (typeof photo.d !== 'string') return [photo, typeof photo.park === 'string' ? photo.park : ''];
    const { d, ...rest } = photo;
    const park = grow(d, before);
    if (park === null) return [rest, ''];
    remember(park, before, d);
    return [{ ...rest, park }, park];
  });
}
