import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, packPark, readPark } from '../../../src/core/park/index.js';
import { RIDES, THINGS } from '../../../src/shared/catalog/index.js';
import { N } from '../../../src/shared/iso.js';
import { partOnly } from '../../helpers/part.mjs';
import { chance, lowTrackState, newState, randomAsk, richState, sketchPark, stepsOf } from './parks.js';

const PARKS = 100;
const STEPS = 100;
const PART = partOnly(import.meta.url);
/** The parks, by number. `npm run quick` takes three of each kind of start: new, rich, free, low track, sketch. */
const NUMBERS = PART ? [0, 1, 2, 3, 4, 7, 8, 9, 12, 17, 18, 19, 27, 28, 29] : Array.from({ length: PARKS }, (_, n) => n);
/** And of the parks for the sun: the first five have each of the three kinds. */
const SUNS = PART ? 5 : 30;

/** Every stretch of the day on every tile: nothing may be in two things at once, and no low track over a path. */
function overlap({ state, world }) {
  const tiles = new Map();
  const add = (tile, from, until, what) => {
    for (const [a, b, other] of tiles.get(tile) ?? []) if (from < b && a < until) return `${what} in ${other} at tile ${tile}`;
    tiles.set(tile, [...(tiles.get(tile) ?? []), [from, until, what]]);
    return world.road[tile] && what !== 'path' ? `${what} on a road at ${tile}` : null;
  };
  for (const [tile, stay] of state.paths) {
    for (const [from, until] of [...(stay.before ?? []), [stay.opens, stay.until ?? 1201]]) {
      const wrong = add(tile, from, until, 'path');
      if (wrong) return wrong;
    }
  }
  for (const stay of [...state.rides, ...state.things]) {
    const spec = RIDES[stay.kind];
    const covered = [];
    if (!spec) covered.push(stay.tile, ...(THINGS[stay.kind].friend ? [stay.front] : []));
    else {
      const [w, h] = (stay.face ?? 0) % 2 ? [spec.h, spec.w] : [spec.w, spec.h];
      for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) covered.push((stay.y + v) * N + stay.x + u);
    }
    const low = (stay.track?.low ?? []).filter((tile) => !covered.includes(tile));
    for (const tile of [...covered, ...low]) {
      const wrong = add(tile, stay.opens, stay.until ?? 1201, `${stay.kind} ${stay.id}`);
      if (wrong) return wrong;
    }
  }
  return null;
}

/** The tiles just outside a ride's lot, on the side that it looks to. */
function rowOf({ kind, x, y, face = 0 }) {
  const [w, h] = face % 2 ? [RIDES[kind].h, RIDES[kind].w] : [RIDES[kind].w, RIDES[kind].h];
  if (face % 2) return Array.from({ length: h }, (_, v) => (y + v) * N + (face === 1 ? x + w : x - 1));
  return Array.from({ length: w }, (_, u) => (face ? y - 1 : y + h) * N + x + u);
}

/** Every ride and stall that is there now can be reached from the gate. */
function unreached({ state, world }) {
  const path = (tile) => state.paths.get(tile)?.until === undefined && state.paths.has(tile)
    || world.road[tile] && state.open.includes(world.areas[world.area[tile]].name);
  const seen = new Set(world.gates);
  for (const tile of seen) for (const next of [tile + 1, tile - 1, tile + N, tile - N]) if (path(next)) seen.add(next);
  for (const ride of state.rides.filter((r) => r.until === undefined)) {
    if (rowOf(ride).some((tile) => !seen.has(tile))) return `the way to ${ride.kind} ${ride.id}`;
  }
  const lost = state.things.find((thing) => thing.until === undefined && thing.gate !== undefined && !seen.has(thing.gate));
  return lost ? `the way to ${lost.kind} ${lost.id}` : null;
}

function benchHolds(park) {
  const { all } = park.friends();
  const busy = park.state.things.filter((t) => t.until === undefined && !t.shut && THINGS[t.kind].friend).length;
  return park.state.island !== 'home' || busy <= all;
}

test(`${NUMBERS.length * STEPS} asks, undos and redos on ${NUMBERS.length} parks`, () => {
  let done = 0;
  let undone = 0;
  let redone = 0;
  // Processor time and asks, in rounds of parks one after the other in turn: a busy moment spoils one round, not all.
  const rounds = Array.from({ length: 5 }, () => ({ spent: 0, asks: 0 }));
  for (const [i, n] of NUMBERS.entries()) {
    const pick = chance(n);
    let start = n % 4 === 0 ? newState() : richState();
    if (n % 10 === 9) start = newState('free');
    if (n % 10 === 7) start = lowTrackState();
    const park = createPark(n % 10 === 8 ? sketchPark().state : start);
    const steps = stepsOf(park);
    let t = 0;
    for (let step = 0; step < STEPS; step++) {
      if (!pick(6)) {
        const way = steps.ahead && !pick(3) ? 'redo' : 'undo';
        if (!steps.take(way, `park ${n}, step ${step}`)) continue;
        if (way === 'undo') undone++;
        else redone++;
        continue;
      }
      t = Math.min(1200, t + pick(30));
      const what = /** @type {any} */ (randomAsk(park, pick));
      const before = packPark(park.state);
      const began = process.cpuUsage();
      const could = park.can(what);
      const answer = park.ask(what, t);
      const used = process.cpuUsage(began);
      rounds[i % rounds.length].spent += used.user + used.system;
      rounds[i % rounds.length].asks++;
      // The same yes or no, the same place and the same way. Only the new numbers may differ.
      assert.deepEqual({ ...could, made: 0 }, { ...answer, made: 0 }, `park ${n}, step ${step}: can and ask, ${JSON.stringify(what)}`);
      if (!answer.ok) {
        assert.equal(packPark(park.state), before, `park ${n}, step ${step}: a refusal changes nothing`);
        continue;
      }
      done++;
      // A move to where it stands already changes nothing, and is no step to undo.
      if (packPark(park.state) !== before || (what.do !== 'move' && what.do !== 'path')) steps.changed(before);
      const where = `park ${n}, step ${step}, ${JSON.stringify(what)}`;
      assert.equal(overlap(park), null, where);
      assert.equal(unreached(park), null, where);
      assert.ok(benchHolds(park), `${where}: more stalls open than friends`);
    }
    const text = packPark(park.state);
    assert.equal(packPark(readPark(text)), text, `park ${n}: comes back the same`);
    assert.deepEqual(createPark(readPark(text)).dayInput(), park.dayInput(), `park ${n}: and gives the same day`);
  }
  assert.ok(done > 25 * NUMBERS.length && undone > 5 * NUMBERS.length && redone > NUMBERS.length, `${done} done, ${undone} undone, ${redone} redone`);
  // can and ask together, processor time: the middle round of five. Nearly all of it is laying a coaster.
  // Measured over all parks in December 2026: 7 to 8.5 ms on a machine that does nothing else, 9.5 with the other
  // tests beside it (it was 5 before the station of a coaster could stand on a raised deck, with a second try for
  // a line that does not fit). The limit leaves room for that noise, not for another step like that one.
  // Not on GitHub, whose machines are slower and busier, and not over a part of the parks.
  const each = rounds.map((round) => round.spent / 1000 / round.asks).sort((a, b) => a - b);
  if (!process.env.CI && !PART) assert.ok(each[2] < 11, `${each.map((ms) => ms.toFixed(1)).join(', ')} ms for can and ask`);
});

test('the sun let go anywhere keeps the park whole', () => {
  for (let n = 0; n < SUNS; n++) {
    const pick = chance(1000 + n);
    const park = createPark([richState(), sketchPark().state, lowTrackState()][n % 3]);
    for (let step = 0; step < 80; step++) {
      const t = pick(1201);
      if (!pick(8)) park[pick(3) ? 'undo' : 'redo']();
      else if (!pick(5)) park.turnedTo(t);
      else park.ask(/** @type {any} */ (randomAsk(park, pick)), t);
      const where = `park ${n}, step ${step}`;
      assert.equal(overlap(park), null, where);
      assert.equal(unreached(park), null, where);
    }
    const text = packPark(park.state);
    assert.equal(packPark(readPark(text)), text);
  }
});
