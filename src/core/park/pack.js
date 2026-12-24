/**
 * @file A park as a short text (docs/architecture.md section 6). The land is never saved. What this version does
 * not know, a part, a kind of ride or thing, or a field, is skipped in the park and written back when saving
 * (`ParkState.kept`), so that an older version never throws away something newer.
 */
import { AREAS, RIDES, THINGS } from '../../shared/catalog/index.js';
import { N, TILES } from '../../shared/iso.js';
import { stayOf } from './paths.js';
import { worldOf } from '../world/index.js';
import { from, packRecord, readRecord, tickFrom } from './record.js';
import { aroundOf, beside, frontOf, isLive, rideTiles, thingTiles } from './stays.js';
import { packTrains, readTrains } from './train-save.js';

/** @typedef {import('../../contracts.js').ParkState} ParkState */

/** The fields of the state that are written as they are, under a short name. */
const PLAIN = [
  ['i', 'island'], ['d', 'day'], ['o', 'open'], ['h', 'hearts'], ['c', 'counted'], ['k', 'cart'], ['n', 'known'],
  ['w', 'kind'], ['q', 'crowd'], ['m', 'theme'], ['a', 'themes'], ['s', 'wishes'],
];
const KINDS = ['plain', 'warm', 'rain'];

/** The fields of a ride or thing that are not written, because they follow from the rest. */
function usual(state, kind, tile, isRide, face) {
  if (isRide) {
    const { gate, out } = RIDES[kind] ? rideTiles({ kind, x: tile % N, y: Math.floor(tile / N), face }) : { gate: undefined, out: undefined };
    return { opens: 0, gate, out };
  }
  if (!THINGS[kind]) return { opens: 0 };
  const front = THINGS[kind].friend ? frontOf(tile, face) : undefined;
  const around = THINGS[kind].friend ? aroundOf(tile, face) : beside(tile);
  return { opens: 0, front, gate: THINGS[kind].on === 'grass' ? undefined : around.find((next) => state.paths.has(next)) };
}

/** Records of one list, sorted by number. */
function packList(state, list, isRide, dictionary) {
  const last = { id: 0, since: 1 };
  return [...list].sort((a, b) => a.id - b.id).map((stay) => {
    const tile = isRide ? stay.y * N + stay.x : stay.tile;
    let kind = dictionary.indexOf(stay.kind);
    if (kind < 0) kind = dictionary.push(stay.kind) - 1;
    const text = `${kind.toString(36)},${packRecord(stay, tile, usual(state, stay.kind, tile, isRide, stay.face), last)}`;
    last.id = stay.id;
    last.since = stay.since;
    return text;
  });
}

/** Path tiles with the same stretch of the day go together, neighbours as `start+count`. */
function packPaths(paths) {
  const groups = new Map();
  for (const [tile, stay] of [...paths].sort((a, b) => a[0] - b[0])) {
    for (const [opens, until] of [...(stay.before ?? []), [stay.opens, stay.until]]) {
      const key = `${opens.toString(36)}~${until === undefined ? '' : until.toString(36)}`;
      const runs = groups.get(key) ?? [];
      const run = runs[runs.length - 1];
      if (run && run[0] + run[1] === tile) run[1] += 1;
      else runs.push([tile, 1]);
      groups.set(key, runs);
    }
  }
  return [...groups].map(([key, runs]) => `${key}=${runs.map(([tile, n]) => tile.toString(36) + (n > 1 ? `+${n.toString(36)}` : '')).join(' ')}`)
    .join(';');
}

/** @param {ParkState} state */
export function packPark(state) {
  const data = /** @type {Record<string, any>} */ ({ v: 1 });
  for (const [short, name] of PLAIN) if (state[name] !== undefined) data[short] = state[name];
  const dictionary = [];
  const rides = packList(state, state.rides, true, dictionary);
  const things = packList(state, state.things, false, dictionary);
  for (const text of state.kept ?? []) {
    const [list, name, value] = JSON.parse(text);
    if (list === 'R' || list === 'T') {
      let kind = dictionary.indexOf(name);
      if (kind < 0) kind = dictionary.push(name) - 1;
      (list === 'R' ? rides : things).push(`${kind.toString(36)},${value}`);
    } else if (name === 'kind') data.w = value;
    else data[name] = value;
  }
  const trains = state.trains?.length ? { L: packTrains(state.trains) } : {};
  return JSON.stringify({ ...data, K: dictionary, R: rides.join(';'), T: things.join(';'), P: packPaths(state.paths), ...trains });
}

const whole = (n, least, most) => Number.isInteger(n) && n >= least && n <= most;
const orNone = (n, least, most) => n === undefined || whole(n, least, most);
const names = (list) => Array.isArray(list) && list.every((name) => typeof name === 'string');
const must = (ok) => {
  if (!ok) throw new Error('not a park');
};

function readPaths(text) {
  const all = new Map();
  // A point only comes from a tick between two ticks: such stretches may touch or be empty once they are whole.
  const loose = String(text).includes('.');
  for (const group of text ? text.split(';') : []) {
    const [times, runs] = group.split('=');
    const [opens, until] = times.split('~').map((part) => (part ? tickFrom(part) : undefined));
    must(whole(opens, 0, 1200) && orNone(until, loose ? opens : opens + 1, 1200));
    for (const run of runs.split(' ')) {
      const [start, count] = run.split('+').map(from);
      must(whole(start, 0, TILES - 1) && orNone(count, 2, TILES - start));
      for (let tile = start; tile < start + (count ?? 1); tile++) {
        if (!all.has(tile)) all.set(tile, []);
        all.get(tile).push([opens, until ?? Infinity]);
      }
    }
  }
  const paths = new Map();
  for (const [tile, list] of [...all].sort((a, b) => a[0] - b[0])) {
    const before = list.sort((a, b) => a[0] - b[0]);
    if (loose) {
      const stay = stayOf(before);
      if (stay) paths.set(tile, stay);
      continue;
    }
    const [opens, until] = before.pop();
    must(before.every(([, end], i) => end < (before[i + 1]?.[0] ?? opens)));
    paths.set(tile, { opens, ...(until === Infinity ? {} : { until }), ...(before.length ? { before } : {}) });
  }
  return paths;
}

/** Reads the records of one list into the state, and checks that nothing stands in anything. */
function readList(state, text, isRide, dictionary, used) {
  const last = { id: 0, since: 1 };
  for (const record of text ? text.split(';') : []) {
    const comma = record.indexOf(',');
    const kind = dictionary[from(record.slice(0, comma))];
    const { tile, fields } = readRecord(record.slice(comma + 1), last);
    must(typeof kind === 'string' && whole(tile, 0, TILES - 1) && whole(fields.id, 1, 1e9));
    if (!(isRide ? RIDES : THINGS)[kind]) {
      // Kept with its number and day written out, so that it can stand anywhere in the list next time.
      const rest = record.slice(comma + 1).split(',').filter((field, i) => !i || !/^[is]/.test(field));
      rest.push(`i${fields.id.toString(36)}`, `s${fields.since?.toString(36) ?? ''}`);
      state.kept.push(JSON.stringify([isRide ? 'R' : 'T', kind, rest.join(',')]));
      continue;
    }
    const stay = { ...usual(state, kind, tile, isRide, fields.face), ...fields, kind, ...(isRide ? { x: tile % N, y: Math.floor(tile / N) } : { tile }) };
    for (const key of Object.keys(stay)) if (stay[key] === undefined) delete stay[key];
    // There and gone between two ticks: it was never there.
    if (stay.until <= stay.opens && /,[ou][0-9a-z]+\./.test(record)) continue;
    must(whole(stay.opens, 0, 1200) && orNone(stay.until, stay.opens + 1, 1200) && orNone(stay.paint, 0, 255) && orNone(stay.face, 1, 1));
    must((stay.grew ?? []).every((t) => whole(t, 0, TILES - 1)));
    must(orNone(stay.gate, 0, TILES - 1) && orNone(stay.out, 0, TILES - 1) && orNone(stay.front, 0, TILES - 1));
    const track = stay.track;
    if (track) must([...track.points, ...track.low, track.round].every(Number.isInteger) && track.points.length % 3 === 0);
    const taken = isRide ? rideTiles(/** @type {any} */ (stay)).lot : thingTiles(/** @type {any} */ (stay));
    must(taken.every((t) => t >= 0 && t < TILES && (!isLive(stay) || !used.has(t))));
    if (isLive(stay)) for (const t of taken) used.add(t);
    (isRide ? state.rides : state.things).push(stay);
  }
}

/**
 * @param {string} text
 * @returns {ParkState|null} null for nonsense
 */
export function readPark(text) {
  try {
    const { v, K: dictionary, R: rides, T: things, P: paths, L: trains, ...rest } = JSON.parse(text);
    must(v === 1 && names(dictionary) && typeof rides === 'string' && typeof things === 'string' && typeof paths === 'string');
    const state = /** @type {any} */ ({ rides: [], things: [], paths: readPaths(paths), kept: [] });
    for (const [key, value] of Object.entries(rest)) {
      const known = PLAIN.find(([short]) => short === key);
      if (known) state[known[1]] = value;
      else state.kept.push(JSON.stringify(['', key, value]));
    }
    must((state.island === 'home' || state.island === 'free') && whole(state.day, 1, 1e9) && names(state.open) && names(state.known));
    must(state.open.every((name) => AREAS.some((area) => area.name === name)));
    must([state.hearts, state.counted, state.cart].every((n) => whole(n, 0, 1e9)) && typeof state.wishes === 'object' && state.wishes);
    must(typeof state.kind === 'string' && [state.crowd, state.theme].every((name) => name === undefined || typeof name === 'string'));
    const themes = state.themes ?? {};
    must(typeof themes === 'object' && !Array.isArray(themes) && names(Object.values(themes)));
    if (!KINDS.includes(state.kind)) {
      // Weather of a later version: an ordinary day here, and written back as it was.
      state.kept.push(JSON.stringify(['', 'kind', state.kind]));
      state.kind = 'plain';
    }
    const used = new Set();
    readList(state, rides, true, dictionary, used);
    readList(state, things, false, dictionary, used);
    readTrains(state, trains, worldOf(state.island).ground);
    if (!state.kept.length) delete state.kept;
    return state;
  } catch {
    return null;
  }
}
