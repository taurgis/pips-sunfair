/**
 * @file A park as a short text (docs/architecture.md section 6). The land is never saved. What this version does
 * not know, a part, a kind of ride or thing, or a field, is skipped in the park and written back when saving
 * (`ParkState.kept`), so that an older version never throws away something newer.
 *
 * What looks another way than south stands in lists of its own (`FR`, `FT`, with `F` for the day they were written),
 * by the names of the kinds: a version that knows no turning keeps these keys as they are. Read where it would not know
 * it, a ride that looks east would lie across its neighbour, and the whole park would be refused.
 *
 * Water has keys of its own too: `W` (its tiles), `WR` (the rides whose boats sail on it) and `WD` (the day). The way of
 * the boats is not written: it follows from the park (afloat.js).
 */
import { AREAS, RIDES, THINGS } from '../../shared/catalog/index.js';
import { moor } from './afloat.js';
import { N, TILES } from '../../shared/iso.js';
import { liftPath, stayOf } from './paths.js';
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
  const rides = packList(state, state.rides.filter((stay) => !stay.face && !stay.boats), true, codeOf);
  const things = packList(state, state.things.filter((stay) => !stay.face), false, codeOf);
  const lists = {
    R: { out: rides, codeOf }, T: { out: things, codeOf },
    FR: { out: packList(state, state.rides.filter((stay) => stay.face && !stay.boats), true, asItIs), codeOf: asItIs },
    FT: { out: packList(state, state.things.filter((stay) => stay.face), false, asItIs), codeOf: asItIs },
    WR: { out: packList(state, state.rides.filter((stay) => stay.boats), true, asItIs), codeOf: asItIs },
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
  const { WR } = lists;
  const wet = state.water?.size || WR.out.length
    ? { W: packPaths(state.water ?? new Map()), ...(WR.out.length ? { WR: WR.out.join(';') } : {}), WD: state.day } : {};
  return JSON.stringify({ ...data, K: dictionary, R: rides.join(';'), T: things.join(';'), P: packPaths(state.paths), ...trains, ...turned, ...wet });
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
 *   `list` FR and FT: what looks another way; WR: the rides with boats. One of these that finds something in its place is
 *   not put there, and waits in the text: a version that did not know it may have built where it stands. `morning`: a day has
 *   passed since it was written
 */
function readList(state, text, how) {
  const { list, nameOf, used, morning } = how;
  const isRide = list.endsWith('R');
  const newer = list !== 'R' && list !== 'T';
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
    must(orNone(fields.face, list.startsWith('F') ? 1 : 0, newer ? 3 : 0));
    const stay = {
      ...usual(state, kind, tile, isRide, fields.face), ...fields, kind, ...(isRide ? { x: tile % N, y: Math.floor(tile / N) } : { tile }),
    };
    for (const key of Object.keys(stay)) if (stay[key] === undefined) delete stay[key];
    // There and gone between two ticks: it was never there.
    if (stay.until <= stay.opens && /,[ou][0-9a-z]+\./.test(record)) continue;
    must(whole(stay.opens, 0, 1200) && orNone(stay.until, stay.opens + 1, 1200) && orNone(stay.paint, 0, 255) && orNone(stay.tale, 0, 9));
    must(orNone(stay.was, 1, 1e9) && orNone(stay.gate, 0, TILES - 1) && orNone(stay.out, 0, TILES - 1) && orNone(stay.front, 0, TILES - 1));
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
      must(newer);
      keep();
      continue;
    }
    if (isLive(stay)) for (const t of taken) used.add(t);
    (isRide ? state.rides : state.things).push(stay);
  }
}

/** The water, and the quays on it as `WR` has them: their boats get their way afterwards (`moorAll`). */
function readWater(state, text, quays, morning, used) {
  must(typeof text === 'string' && typeof quays === 'string');
  const all = readPaths(text);
  const water = morning ? new Map([...all].filter(([, stay]) => stay.until === undefined).map(([tile]) => [tile, { opens: 0 }])) : all;
  if (quays) {
    for (const train of liveTrains(state)) for (const tiles of Object.values(tilesOf(train))) for (const tile of tiles) used.add(tile);
    for (const [tile, stay] of state.paths) if (stay.until === undefined) used.add(tile);
    const before = state.rides.length;
    readList(state, quays, { list: 'WR', nameOf: (name) => name, used, morning });
    for (const ride of state.rides.slice(before)) ride.boats = { way: [], round: 0 };
  }
  // A version that knows no water may have built on it: that stays, and the water there is gone from when it came.
  const dry = (tiles, stay) => {
    for (const tile of tiles) if (tile >= 0 && water.has(tile) && water.get(tile).until === undefined) liftPath(water, tile, stay.opens);
  };
  for (const ride of state.rides.filter(isLive)) dry([...rideTiles(ride).lot, ...rideTiles(ride).row], ride);
  for (const thing of state.things.filter(isLive)) dry([...thingTiles(thing), ...(thing.gate === undefined ? [] : [thing.gate])], thing);
  if (water.size) state.water = water;
}

/** Every quay gets its boats. One that has no way any more waits in the text, as one that found its place taken. */
function moorAll(state) {
  if (!state.rides.some((ride) => ride.boats)) return;
  for (const ride of moor(state, worldOf(state.island))) {
    const [record] = packList(state, [ride], true, (name) => name);
    const rest = record.split(',').slice(1).filter((field, i) => !i || !/^[is]/.test(field));
    state.kept.push(JSON.stringify(['WR', ride.kind, [...rest, `i${ride.id.toString(36)}`, `s${ride.since?.toString(36) ?? ''}`].join(',')]));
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
    const { v, K: dictionary, R: rides, T: things, P: paths, L: trains, F: written, FR = '', FT = '', W: water, WR = '', WD, ...rest } = JSON.parse(text);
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
    }
    if (water !== undefined) readWater(state, water, WR, WD !== state.day, used);
    if (FR || FT || WR) renumber(state);
    if (water !== undefined) moorAll(state);
    if (!state.kept.length) delete state.kept;
    return state;
  } catch {
    return null;
  }
}
