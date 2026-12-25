/** @file Water for tests: lakes, a quay on one, and what must hold in every park with water. */
import assert from 'node:assert/strict';
import { createPark } from '../../../src/core/park/index.js';
import { bridgesOf } from '../../../src/core/park/bridges.js';
import { sailable, sailedOn } from '../../../src/core/park/boats.js';
import { gridOf } from '../../../src/core/park/grid.js';
import { liveRides, liveThings, rideTiles, thingTiles } from '../../../src/core/park/stays.js';
import { waterNow } from '../../../src/core/park/water.js';
import { GROUNDS, RIDES } from '../../../src/shared/catalog/index.js';
import { N, TILES } from '../../../src/shared/iso.js';
import { randomAsk, richState } from './parks.js';

/** No ride in the catalog has boats before its package: a test lends them to one. */
export const BOAT = 'teacups';
export const lendBoats = () => { RIDES[BOAT].boats = true; };

/** The tiles round a rectangle, as a finger draws them. */
export function loop(x, y, w, h) {
  const at = (a, b) => b * N + a;
  return [
    ...Array.from({ length: w }, (_, i) => at(x + i, y)), ...Array.from({ length: h - 2 }, (_, i) => at(x + w - 1, y + 1 + i)),
    ...Array.from({ length: w }, (_, i) => at(x + w - 1 - i, y + h - 1)), ...Array.from({ length: h - 2 }, (_, i) => at(x, y + h - 2 - i)),
  ];
}

export const block = (x, y, w, h) => Array.from({ length: w * h }, (_, i) => (y + Math.floor(i / w)) * N + x + (i % w));

/** The first rectangle of this size, from the middle out, that can be all water, with grass round it: left, top, right, bottom. */
export function spot(park, w, h, [left, top, right, bottom] = [1, 1, 1, 1]) {
  const grid = gridOf(park.state, park.world);
  const spots = [];
  for (let y = top + 4; y < N - h - bottom - 4; y++) for (let x = left + 4; x < N - w - right - 4; x++) spots.push([x, y]);
  spots.sort((a, b) => Math.hypot(a[0] - 26, a[1] - 44) - Math.hypot(b[0] - 26, b[1] - 44));
  return spots.find(([x, y]) => block(x - left, y - top, w + left + right, h + top + bottom)
    .every((tile) => grid.pours(tile) && grid.free(tile)));
}

/** Room for a quay on each side of a lake. */
const ROOM = [[0, 0, 0, 5], [0, 0, 5, 0], [0, 5, 0, 0], [5, 0, 0, 0]];

/**
 * A rich park with a lake and, when a quay facing `face` fits, one on its bank.
 * @returns {{ park: import('../../../src/contracts.js').Park, lake: [number, number, number, number], quay: number|null }}
 */
export function quayPark(face = 0, w = 5, h = 4) {
  const park = createPark(richState());
  const [x, y] = /** @type {[number, number]} */ (spot(park, w, h, /** @type {[number, number, number, number]} */ (ROOM[face])));
  assert.ok(park.ask({ do: 'water', tiles: loop(x, y, w, h) }, 0).ok);
  /* A quay that looks south stands north of its water: its back to it. */
  const places = [[x + 2.5, y + h + 2], [x + w + 2, y + 2], [x + 2.5, y - 2], [x - 2, y + 2]];
  const [px, py] = places[face];
  const said = park.ask({ do: 'ride', kind: BOAT, x: px, y: py, face: /** @type {0|1|2|3} */ (face) }, 0);
  return { park, lake: [x, y, w, h], quay: said.ok ? said.made[0] : null };
}

/** Something that a child who likes water could ask. */
export function waterAsk(park, pick) {
  const x = 16 + pick(30);
  const y = 26 + pick(32);
  const at = y * N + x;
  const wet = [...(park.state.water ?? new Map()).keys()];
  const some = () => wet[pick(wet.length)];
  const straight = (from, n) => {
    const step = pick(2) ? 1 : N;
    return Array.from({ length: n }, (_, i) => from + i * step).filter((tile) => tile >= 0 && tile < TILES);
  };
  switch (pick(12)) {
    case 0: return { do: 'water', tiles: straight(at, 2 + pick(10)) };
    case 1: case 2: return { do: 'water', tiles: loop(x, y, 3 + pick(7), 3 + pick(6)) };
    case 3: return { do: 'water', tiles: wet.length ? straight(some(), 1 + pick(8)) : [at] };
    case 4: return { do: 'dry', tiles: wet.length ? straight(some(), 1 + pick(5)) : [at] };
    case 5: return { do: 'path', tiles: wet.length ? straight(some() - pick(4) * (pick(2) ? 1 : N), 3 + pick(8)) : straight(at, 4) };
    case 6: case 7: {
      if (!wet.length) return { do: 'water', tiles: loop(x, y, 6, 5) };
      const tile = some();
      const [a, b] = [tile % N, Math.floor(tile / N)];
      const face = /** @type {0|1|2|3} */ (pick(4));
      const [dx, dy] = [[0, 2.5], [2.5, 0], [0, -2.5], [-2.5, 0]][face];
      return { do: 'ride', kind: BOAT, x: a + dx, y: b + dy, face };
    }
    default: return randomAsk(park, pick);
  }
}

/** Fails when something lies on water that may not, when boats have no round, or when a bridge over them has no ramps. */
export function sound({ state, world }, where) {
  const wet = waterNow(state);
  const dry = (tile, what) => assert.equal(wet[tile] ?? 0, 0, `${where}: water under ${what} at ${tile}`);
  for (const ride of liveRides(state)) for (const tile of [...rideTiles(ride).lot, ...rideTiles(ride).row]) dry(tile, ride.kind);
  for (const thing of liveThings(state)) {
    for (const tile of thingTiles(thing)) dry(tile, thing.kind);
    if (thing.gate !== undefined) dry(thing.gate, `the gate of ${thing.kind}`);
  }
  for (let tile = 0; tile < TILES; tile++) {
    if (!wet[tile]) continue;
    assert.ok(world.ground[tile] && world.ground[tile] !== GROUNDS.indexOf('sand') && !world.road[tile], `${where}: water at ${tile}`);
  }
  const free = sailable(state);
  const taken = new Set();
  for (const ride of liveRides(state).filter((one) => one.boats)) {
    const { way, round } = ride.boats;
    assert.equal(new Set(way).size, way.length, `${where}: a way with a tile twice`);
    assert.ok(round > 0 && round <= 150 && way.length >= 6, `${where}: a round of ${way.length} tiles, ${round} ticks`);
    way.forEach((tile, i) => {
      const next = way[(i + 1) % way.length];
      assert.ok([1, N].includes(Math.abs(next - tile)), `${where}: a way that jumps at ${tile}`);
      assert.ok(free[tile], `${where}: boats on land at ${tile}`);
      assert.ok(!taken.has(tile), `${where}: two quays share ${tile}`);
    });
    for (const tile of way) taken.add(tile);
  }
  const grid = gridOf(state, world);
  assert.deepEqual(bridgesOf({ path: grid.path, sailed: sailedOn(state), held: grid.held() }).bad, [], `${where}: a bridge without ramps`);
}

/** The stretches of every tile before tick `t`. */
export const before = (map, t) => [...(map ?? [])].flatMap(([tile, stay]) => [...(stay.before ?? []), [stay.opens, stay.until ?? 1200]]
  .filter(([from]) => from < t).map(([from, to]) => `${tile}:${from}-${Math.min(to, t)}`)).sort();
