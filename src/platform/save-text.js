/**
 * @file The parks of the photos, written small. A photo keeps the park as it was, up to 6 KB, and there can
 * be ninety of them: written out they would take 540 KB, and the whole save has to stay under 300 KB.
 * Photos of one island are often much alike, so each park is stored as what it shares with another one.
 *
 * In the stored text such a photo has `d` or `e` in place of `park`: ordinary characters stand for themselves,
 * `~from:length;` copies from that other park and from what was written already (both in base 36), and
 * `~;` is a `~`. `d` is against the park of the photo right before it. `e` is against the park of the photo
 * `b` places back, for when that one is much more alike: the child went to and fro between parks.
 * The game before `e` reads only `d`: it leaves an `e` photo out. So after one, `e` is written up to the next
 * park in full, never a `d` that it would read against the wrong park.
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

/** When what differs from the park before is more than this part of the park, an earlier one is looked for. */
const POOR = 1 / 4;
/** So many pieces of so many characters say how alike two parks are. */
const SAMPLES = 40;
const SAMPLE = 16;

/** What was worked out already, so that a save does not do it again: park -> the other park -> the result. */
const written = new Map();
/** The earlier park that was found to be most alike: park -> that park. */
const alike = new Map();

function remember(park, base, d) {
  if (written.size >= REMEMBERED) written.clear();
  if (!written.has(park)) written.set(park, new Map());
  written.get(park).set(base, d);
}

/** What the park does not share with `base`. */
function delta(park, base) {
  if (!written.get(park)?.has(base)) remember(park, base, shrink(park, base));
  return written.get(park).get(base);
}

/** Of these parks the one with the most of this one in it. */
function closest(park, earlier) {
  const step = Math.max(1, Math.floor((park.length - SAMPLE) / SAMPLES));
  const samples = [];
  for (let at = 0; at + SAMPLE <= park.length; at += step) samples.push(park.slice(at, at + SAMPLE));
  let best = '';
  let most = 0;
  for (const other of new Set(earlier)) {
    const found = samples.filter((sample) => other.includes(sample)).length;
    // A later one counts when it is as good: it stays in the album longer.
    if (found >= most) {
      best = other;
      most = found;
    }
  }
  return best;
}

/** The park to write this one against: the one before it, or an earlier one when that one is far more alike. */
function baseOf(park, earlier) {
  const before = earlier[earlier.length - 1] ?? '';
  if (delta(park, before).length <= park.length * POOR) return before;
  if (!earlier.includes(alike.get(park))) {
    if (alike.size >= REMEMBERED) alike.clear();
    alike.set(park, closest(park, earlier));
  }
  const other = alike.get(park);
  return delta(park, other).length < delta(park, before).length ? other : before;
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

/** `change` each photo of each island, in order, with what `change` gave for the photos before it. */
function eachPhoto(data, change) {
  if (!isObject(data) || !Array.isArray(data.islands)) return data;
  const islands = data.islands.map((island) => {
    if (!isObject(island) || !Array.isArray(island.album)) return island;
    /** The park of each photo so far, '' when it has none. */
    const parks = [];
    /** Whether the game before `e` can read the photo before this one. */
    const known = { old: true };
    const album = island.album.map((photo) => {
      if (!isObject(photo)) {
        parks.push('');
        return photo;
      }
      const [out, park] = change(photo, parks, known);
      parks.push(park);
      return out;
    });
    return { ...island, album };
  });
  return { ...data, islands };
}

/** A save as it is stored. */
export function packAlbums(save) {
  return eachPhoto(save, (photo, parks, known) => {
    const { park, ...rest } = photo;
    const base = baseOf(park, parks);
    const d = delta(park, base);
    // In full when that is shorter, and when there is no park to hold it against.
    if (d.length >= park.length || (!known.old && !base)) {
      known.old = true;
      return [photo, park];
    }
    if (known.old && base === (parks[parks.length - 1] ?? '')) return [{ ...rest, d }, park];
    known.old = false;
    return [{ ...rest, e: d, b: parks.length - parks.lastIndexOf(base) }, park];
  });
}

/** Stored data back to a save; `sanitize()` drops a photo whose park could not be made. */
export function unpackAlbums(data) {
  return eachPhoto(data, (photo, parks) => {
    const { d, e, b, ...rest } = photo;
    const far = typeof e === 'string';
    if (!far && typeof d !== 'string') return [photo, typeof photo.park === 'string' ? photo.park : ''];
    // Against a park that is not there, an `e` photo would come out as nonsense: it is left out.
    const base = far ? parks[parks.length - b] : parks[parks.length - 1] ?? '';
    const park = typeof base === 'string' && (base || !far) ? grow(far ? e : d, base) : null;
    if (park === null) return [rest, ''];
    remember(park, base, far ? e : d);
    return [{ ...rest, park }, park];
  });
}
