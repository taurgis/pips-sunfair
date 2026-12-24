/**
 * @file A park as a short text (docs/architecture.md section 6). The land is never saved. What this version does
 * not know, a part, a kind of ride or thing, or a field, is skipped in the park and written back when saving
 * (`ParkState.kept`), so that an older version never throws away something newer.
 *
 * What looks another way than south stands in lists of its own (`FR`, `FT`, with `F` for the day they were written),
 * by the names of the kinds: a version that knows no turning keeps these keys as they are. Read where it would not know
 * it, a ride that looks east would lie across its neighbour, and the whole park would be refused.
 */
import { AREAS, RIDES, THINGS } from '../../shared/catalog/index.js';
import { N, TILES } from '../../shared/iso.js';
import { stayOf } from './paths.js';
import { worldOf } from '../world/index.js';
import { from, packRecord, readRecord, tickFrom } from './record.js';
import { tilesOf } from '../train/way.js';
import { aroundOf, beside, frontOf, isLive, liveTrains, nextId, rideTiles, thingTiles } from './stays.js';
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
function packList(state, list, isRide, codeOf) {
  const last = { id: 0, since: 1 };
  return [...list].sort((a, b) => a.id - b.id).map((stay) => {
    const tile = isRide ? stay.y * N + stay.x : stay.tile;
    const text = `${codeOf(stay.kind)},${packRecord(stay, tile, usual(state, stay.kind, tile, isRide, stay.face), last)}`;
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
  const codeOf = (name) => {
    let kind = dictionary.indexOf(name);
    if (kind < 0) kind = dictionary.push(name) - 1;
    return kind.toString(36);
  };
  const asItIs = (name) => name;
  const rides = packList(state, state.rides.filter((stay) => !stay.face), true, codeOf);
  const things = packList(state, state.things.filter((stay) => !stay.face), false, codeOf);
  const lists = {
    R: { out: rides, codeOf }, T: { out: things, codeOf },
    FR: { out: packList(state, state.rides.filter((stay) => stay.face), true, asItIs), codeOf: asItIs },
    FT: { out: packList(state, state.things.filter((stay) => stay.face), false, asItIs), codeOf: asItIs },
  };
  for (const text of state.kept ?? []) {
    const [list, name, value] = JSON.parse(text);
    if (lists[list]) lists[list].out.push(`${lists[list].codeOf(name)},${value}`);
    else if (name === 'kind') data.w = value;
    else data[name] = value;
  }
  const trains = state.trains?.length ? { L: packTrains(state.trains) } : {};
  const { FR, FT } = lists;
  const turned = FR.out.length || FT.out.length ? { F: state.day, FR: FR.out.join(';'), FT: FT.out.join(';') } : {};
  return JSON.stringify({ ...data, K: dictionary, R: rides.join(';'), T: things.join(';'), P: packPaths(state.paths), ...trains, ...turned });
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

/**
 * Reads the records of one list into the state, and checks that nothing stands in anything.
 * @param {{ list: string, nameOf: (code: string) => unknown, used: Set<number>, morning?: boolean }} how
 *   `list` FR and FT: what looks another way. One of these that finds something in its place is not put there, and waits in
 *   the text: a version that knows no turning may have built where it stands. `morning`: a day has passed since it was written
 */
function readList(state, text, how) {
  const { list, nameOf, used, morning } = how;
  const isRide = list.endsWith('R');
  const turned = list.startsWith('F');
  const last = { id: 0, since: 1 };
  for (const record of text ? text.split(';') : []) {
    const comma = record.indexOf(',');
    const kind = /** @type {string} */ (nameOf(record.slice(0, comma)));
    const { tile, fields } = readRecord(record.slice(comma + 1), last);
    must(typeof kind === 'string' && whole(tile, 0, TILES - 1) && whole(fields.id, 1, 1e9));
    // Kept with its number and day written out, so that it can stand anywhere in the list next time.
    const keep = () => {
      const rest = record.slice(comma + 1).split(',').filter((field, i) => !i || !/^[is]/.test(field));
      rest.push(`i${fields.id.toString(36)}`, `s${fields.since?.toString(36) ?? ''}`);
      state.kept.push(JSON.stringify([list, kind, rest.join(',')]));
    };
    if (!(isRide ? RIDES : THINGS)[kind]) {
      keep();
      continue;
    }
    must(orNone(fields.face, turned ? 1 : 0, turned ? 3 : 0));
    const stay = {
      ...usual(state, kind, tile, isRide, fields.face), ...fields, kind, ...(isRide ? { x: tile % N, y: Math.floor(tile / N) } : { tile }),
    };
    for (const key of Object.keys(stay)) if (stay[key] === undefined) delete stay[key];
    // There and gone between two ticks: it was never there.
    if (stay.until <= stay.opens && /,[ou][0-9a-z]+\./.test(record)) continue;
    must(whole(stay.opens, 0, 1200) && orNone(stay.until, stay.opens + 1, 1200) && orNone(stay.paint, 0, 255));
    must(orNone(stay.gate, 0, TILES - 1) && orNone(stay.out, 0, TILES - 1) && orNone(stay.front, 0, TILES - 1));
    must((stay.grew ?? []).every((t) => whole(t, 0, TILES - 1)));
    const track = stay.track;
    if (track) must([...track.points, ...track.low, track.round].every(Number.isInteger) && track.points.length % 3 === 0);
    if (morning) {
      if (stay.until !== undefined) continue;
      stay.opens = 0;
    }
    const taken = isRide ? rideTiles(/** @type {any} */ (stay)).lot : thingTiles(/** @type {any} */ (stay));
    const fits = taken.every((t) => t >= 0 && t < TILES && (!isLive(stay) || !used.has(t)));
    if (!fits) {
      must(turned);
      keep();
      continue;
    }
    if (isLive(stay)) for (const t of taken) used.add(t);
    (isRide ? state.rides : state.things).push(stay);
  }
}

/** What was built by a version that did not see the turned ones may have taken their numbers. */
function renumber(state) {
  const seen = new Set((state.trains ?? []).map((train) => train.id));
  for (const list of [state.rides, state.things]) {
    // Those that look south come first: they keep theirs.
    for (const stay of list) {
      if (seen.has(stay.id)) stay.id = nextId(state);
      seen.add(stay.id);
    }
    list.sort((a, b) => a.id - b.id);
  }
}

/**
 * @param {string} text
 * @returns {ParkState|null} null for nonsense
 */
export function readPark(text) {
  try {
    const { v, K: dictionary, R: rides, T: things, P: paths, L: trains, F: written, FR = '', FT = '', ...rest } = JSON.parse(text);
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
    const nameOf = (code) => dictionary[from(code)];
    readList(state, rides, { list: 'R', nameOf, used });
    readList(state, things, { list: 'T', nameOf, used });
    readTrains(state, trains, worldOf(state.island).ground);
    must(typeof FR === 'string' && typeof FT === 'string');
    if (FR || FT) {
      for (const train of liveTrains(state)) for (const tiles of Object.values(tilesOf(train))) for (const tile of tiles) used.add(tile);
      for (const [tile, stay] of state.paths) if (stay.until === undefined) used.add(tile);
      const how = { nameOf: (name) => name, used, morning: written !== state.day };
      readList(state, FR, { ...how, list: 'FR' });
      readList(state, FT, { ...how, list: 'FT' });
      renumber(state);
    }
    if (!state.kept.length) delete state.kept;
    return state;
  } catch {
    return null;
  }
}
