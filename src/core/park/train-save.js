/**
 * @file The trains in a saved park, under `L`, one record each: `tile` of the first rail, the fields of every stay
 * (record.js), `w` the way and `q` the stops. The way is its first direction and then the turns, three to a
 * character, so that a train takes less than 200 characters.
 */
import { TILES } from '../../shared/iso.js';
import { LEAST_STOPS, MOST_STOPS } from '../train/constants.js';
import { dirIn, entry, haltOf, stepFrom, straightAt, tileIn, tilesOf } from '../train/way.js';
import { from, packRecord, readRecord } from './record.js';
import { beside, isLive, liveRides, liveThings, nextId, rideTiles, thingTiles } from './stays.js';

/** @typedef {import('../../contracts.js').ParkState} ParkState */
/** @typedef {import('../../contracts.js').Train} Train */

const to = (n) => n.toString(36);
/** A way is at least and at most so many tiles. */
const SHORT = 12;
const LONG = 400;
/** The turns that rails can take: one eighth left, straight on, one eighth right. */
const TURNS = [7, 0, 1];

/** `closed`, the first direction, the number of tiles, and the turns. */
function packWay(train) {
  const dirs = train.way.map(dirIn);
  let turns = '';
  for (let k = 1; k < dirs.length; k += 3) {
    let value = 0;
    for (let i = 0; i < 3; i++) value = value * 3 + Math.max(0, k + i < dirs.length ? TURNS.indexOf((dirs[k + i] - dirs[k + i - 1] + 8) % 8) : 1);
    turns += to(value);
  }
  return `${train.closed ? 1 : 0}${dirs[0]}${to(dirs.length)}.${turns}`;
}

/** The way from the tile of its first rail, or null when it is not one. */
function readWay(first, text) {
  const found = /^([01])([0-7])([0-9a-z]+)\.([0-9a-q]*)$/.exec(text ?? '');
  const n = found ? from(found[3]) : 0;
  if (!found || !(n >= SHORT && n <= LONG) || found[4].length !== Math.ceil((n - 1) / 3)) return null;
  const closed = found[1] === '1';
  let dir = Number(found[2]);
  let tile = first;
  const way = [entry(tile, dir)];
  for (let k = 1; k < n; k++) {
    const value = from(found[4][Math.floor((k - 1) / 3)]);
    const turn = Math.floor(value / [9, 3, 1][(k - 1) % 3]) % 3;
    dir = (dir + TURNS[turn]) % 8;
    tile = stepFrom(tile, dir);
    if (tile < 0) return null;
    way.push(entry(tile, dir));
  }
  return closed && stepFrom(tile, Number(found[2])) !== first ? null : { way, closed };
}

const packStops = (stops) => stops.map((stop) => `${to(stop.at)}.${stop.side > 0 ? 1 : 0}.${to(stop.gate)}`).join(':');

function readStops(text, way, closed) {
  const stops = String(text).split(':').map((part) => {
    const [at, side, gate] = part.split('.');
    return { at: from(at), side: /** @type {1|-1} */ (side === '1' ? 1 : -1), gate: from(gate) };
  });
  const n = way.length;
  const good = stops.every((stop) => stop.at >= 0 && stop.at < n && stop.gate >= 0 && stop.gate < TILES && straightAt({ way, closed }, stop.at));
  return good && stops.length >= LEAST_STOPS && stops.length <= MOST_STOPS ? stops : null;
}

/** @param {Train[]} trains @returns {string} */
export function packTrains(trains) {
  const last = { id: 0, since: 1 };
  return [...trains].sort((a, b) => a.id - b.id).map((train) => {
    const { way, closed: _closed, stops, ...stay } = /** @type {any} */ (train);
    const text = `${packRecord(stay, tileIn(way[0]), { opens: 0 }, last)},w${packWay(train)},q${packStops(stops)}`;
    last.id = train.id;
    last.since = train.since;
    return text;
  }).join(';');
}

/** Whether nothing stands where these rails run, on land or over the sea. */
function lies(train, taken, ground) {
  const { rails, corners, platforms } = tilesOf(train);
  const clear = (tile) => tile >= 0 && !taken.has(tile);
  return rails.every(clear) && corners.every(clear) && platforms.every((tile) => clear(tile) && ground[tile] > 0)
    && train.stops.every((stop) => beside(stop.gate).some((next) => haltOf(train, stop).platform.includes(next)));
}

/**
 * Reads the trains into a state that has its rides, things and paths. A train that cannot be read, or that something
 * stands on, as after a change by a version without trains, is left out: never the park.
 * @param {ParkState} state @param {unknown} text @param {Uint8Array} ground `World.ground`
 */
export function readTrains(state, text, ground) {
  if (typeof text !== 'string' || !text) return;
  const taken = new Set();
  for (const ride of liveRides(state)) {
    for (const tile of [...rideTiles(ride.kind, ride.x, ride.y).lot, ...(ride.track?.low ?? [])]) taken.add(tile);
  }
  for (const thing of liveThings(state)) for (const tile of thingTiles(thing.kind, thing.tile)) taken.add(tile);
  const last = { id: 0, since: 1 };
  const trains = [];
  for (const record of text.split(';')) {
    try {
      const { tile, fields } = readRecord(record, last);
      const kept = fields.kept ?? [];
      const way = readWay(tile, kept.find((field) => field[0] === 'w')?.slice(1));
      const stops = way && readStops(kept.find((field) => field[0] === 'q')?.slice(1), way.way, way.closed);
      if (!way || !stops) continue;
      const rest = kept.filter((field) => field[0] !== 'w' && field[0] !== 'q');
      const train = /** @type {any} */ ({
        opens: 0, ...fields, way: way.way, stops, ...(way.closed ? { closed: true } : {}), ...(rest.length ? { kept: rest } : {}),
      });
      if (!rest.length) delete train.kept;
      for (const key of Object.keys(train)) if (train[key] === undefined) delete train[key];
      if (!(train.id >= 1 && train.opens >= 0 && train.opens <= 1200) || (train.until !== undefined && !(train.until > train.opens))) continue;
      if (isLive(train)) {
        if (!lies(train, taken, ground)) continue;
        const { rails, corners, platforms } = tilesOf(train);
        for (const at of [...rails, ...corners, ...platforms]) taken.add(at);
      }
      // A version without trains may have given its number away.
      if ([...state.rides, ...state.things, ...trains].some((stay) => stay.id === train.id)) train.id = nextId(state, { rides: [], things: [], trains });
      trains.push(train);
    } catch {
      // Left out, like any train that cannot be read.
    }
  }
  if (trains.length) state.trains = trains;
}
