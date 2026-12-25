import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, packPark, readPark, standingWild } from '../../../src/core/park/index.js';
import { gridOf } from '../../../src/core/park/grid.js';
import { boatWay } from '../../../src/core/park/boats.js';
import { bridgesOf } from '../../../src/core/park/bridges.js';
import { N, TILES } from '../../../src/shared/iso.js';
import { THINGS } from '../../../src/shared/catalog/index.js';
import { LAKE } from '../../../src/shared/water.js';
import { partOnly } from '../../helpers/part.mjs';
import { chance, newState, randomAsk, richState, sketchPark, stepsOf } from './parks.js';
import { BOAT, before, block, lendBoats, loop, quayPark, sound, spot, waterAsk } from './water.js';

const PART = partOnly(import.meta.url);
lendBoats();

const PARKS = PART ? 12 : 100;
const STEPS = 100;
const byId = (a, b) => a.id - b.id;
const sorted = (state) => ({ ...state, rides: [...state.rides].sort(byId), things: [...state.things].sort(byId) });

/** A park that is read back has the same water, quays and boats, and gives the same day. */
function comesBack(park, where) {
  const text = packPark(park.state);
  const back = readPark(text);
  assert.ok(back, `${where}: ${text}`);
  assert.equal(packPark(back), text, where);
  assert.deepEqual(createPark(back).dayInput(), park.dayInput(), `${where}: the same day`);
  assert.deepEqual(sorted(back).rides.map((ride) => ride.boats), sorted(park.state).rides.map((ride) => ride.boats), `${where}: the same boats`);
}

function startOf(n) {
  if (n % 5 === 0) return newState();
  if (n % 5 === 1) return sketchPark().state;
  if (n % 5 === 2) return richState();
  return quayPark(n % 4).park.state;
}

test(`${PARKS * STEPS} asks, undos and redos with water, bridges and boats on ${PARKS} parks`, () => {
  const seen = { done: 0, undone: 0, quays: 0, bridged: 0, why: /** @type {Record<string, number>} */ ({}) };
  for (let n = 0; n < PARKS; n++) {
    const pick = chance(1000 + n);
    const park = createPark(startOf(n));
    const steps = stepsOf(park);
    let t = 0;
    for (let step = 0; step < STEPS; step++) {
      if (!pick(7)) {
        const way = steps.ahead && !pick(3) ? 'redo' : 'undo';
        if (steps.take(way, `park ${n}, step ${step}`) && way === 'undo') seen.undone++;
        continue;
      }
      t = Math.min(1199, t + pick(20));
      const what = /** @type {any} */ (waterAsk(park, pick));
      const where = `park ${n}, step ${step}, ${JSON.stringify(what)}`;
      const text = packPark(park.state);
      const [water, paths] = [before(park.state.water, t), before(park.state.paths, t)];
      const could = park.can(what);
      const answer = park.ask(what, t);
      assert.deepEqual({ ...could, made: 0 }, { ...answer, made: 0 }, `${where}: can and ask`);
      if (!answer.ok) {
        seen.why[answer.why] = (seen.why[answer.why] ?? 0) + 1;
        assert.equal(packPark(park.state), text, `${where}: a refusal changes nothing`);
        continue;
      }
      seen.done++;
      if (packPark(park.state) !== text || (what.do !== 'move' && what.do !== 'path' && what.do !== 'water')) steps.changed(text);
      assert.deepEqual(before(park.state.water, t), water, `${where}: what was, stays`);
      assert.deepEqual(before(park.state.paths, t), paths, `${where}: the paths that were, stay`);
      sound(park, where);
      if (step % 20 === 19) comesBack(park, where);
    }
    comesBack(park, `park ${n}`);
    seen.quays += park.state.rides.filter((ride) => ride.boats && ride.until === undefined).length;
    seen.bridged += [...(park.state.water?.keys() ?? [])].filter((tile) => park.state.paths.has(tile)).length;
  }
  console.log(`# ${seen.done} done, ${seen.undone} undone, ${seen.quays} quays and ${seen.bridged} bridge tiles at the end,`
    + ` refused: ${JSON.stringify(seen.why)}`);
  assert.ok(seen.quays > PARKS / 5 && seen.bridged > PARKS, 'the asks reach quays and bridges');
});

test('a lake takes nothing that a child put down, and Undo gives every tree and flower back', () => {
  const pick = chance(7);
  const busy = sketchPark();
  // Every kind of thing there is: whatever a child can put down stays.
  const kinds = Object.keys(THINGS);
  for (let i = 0; i < 300; i++) busy.ask({ do: 'thing', kind: kinds[pick(kinds.length)], x: 16 + pick(34), y: 24 + pick(36) }, 0);
  const start = busy.state;
  const lakes = PART ? 100 : 1000;
  let tiles = 0;
  let felled = 0;
  for (let n = 0; n < lakes; n++) {
    const park = createPark(start);
    const text = packPark(park.state);
    const wild = standingWild(park.world, park.state);
    const stood = park.state.things.map((thing) => `${thing.id}@${thing.tile}`);
    const answer = park.ask({ do: 'water', tiles: loop(12 + pick(34), 22 + pick(34), 3 + pick(9), 3 + pick(8)) }, 0);
    if (!answer.ok || !park.state.water) continue;
    tiles += park.state.water.size;
    felled += wild.length - standingWild(park.world, park.state).length;
    assert.deepEqual(park.state.things.map((thing) => `${thing.id}@${thing.tile}`), stood, `lake ${n}`);
    sound(park, `lake ${n}`);
    assert.ok(park.undo());
    assert.equal(packPark(park.state), text, `lake ${n}: undone`);
    assert.deepEqual(standingWild(park.world, park.state), wild, `lake ${n}: what grows is back`);
  }
  assert.ok(tiles > lakes * 8 && felled > lakes / 5, `${tiles} tiles of water, ${felled} grown things gave way`);
});

test('a line that comes round fills, up to 150 tiles; grass over the water empties the inside too', () => {
  const park = createPark(newState('free'));
  const [x, y] = /** @type {[number, number]} */ (spot(park, 8, 8));
  assert.ok(park.ask({ do: 'water', tiles: loop(x, y, 8, 8) }, 0).ok);
  assert.equal(park.state.water.size, 64);
  assert.ok(park.ask({ do: 'dry', tiles: loop(x + 1, y + 1, 6, 6) }, 0).ok);
  assert.equal(park.state.water.size, 64 - 36, 'the ring round it stays');
  assert.ok(park.ask({ do: 'water', tiles: block(x + 3, y + 3, 1, 1) }, 0).ok);
  assert.ok(park.ask({ do: 'dry', tiles: block(x, y, 1, 8) }, 0).ok);
  assert.equal(park.state.water.size, 29 - 8, 'a line that does not come round takes what lies under it');
  assert.ok(14 * 14 > LAKE);
  const big = createPark(newState('free'));
  const found = spot(big, 14, 14);
  if (found) {
    assert.ok(big.ask({ do: 'water', tiles: loop(...found, 14, 14) }, 0).ok);
    assert.equal(big.state.water.size, 52, 'larger stays a ring');
  }
});

test('every way that boats find is one ring without a tile twice', () => {
  const pick = chance(11);
  let ways = 0;
  for (let n = 0; n < (PART ? 4000 : 20000) && ways < 500; n++) {
    const wet = new Uint8Array(TILES);
    for (let k = 2 + pick(5); k > 0; k--) for (const tile of block(20 + pick(8), 20 + pick(8), 2 + pick(6), 2 + pick(5))) wet[tile] = 1;
    for (let k = pick(6); k > 0; k--) for (const tile of block(20 + pick(12), 20 + pick(12), 1 + pick(2), 1 + pick(2))) wet[tile] = 0;
    const along = pick(2) ? 1 : N;
    const first = (20 + pick(12)) * N + 20 + pick(12);
    const back = pick(2) ? -1 : 1;
    const way = boatWay(wet, Array.from({ length: 3 }, (_, i) => first + back * i * along));
    if (!way) continue;
    ways++;
    assert.equal(new Set(way).size, way.length);
    assert.ok(way.length >= 6);
    way.forEach((tile, i) => assert.ok(wet[tile] && [1, N].includes(Math.abs(way[(i + 1) % way.length] - tile)), `water ${n} at ${tile}`));
  }
  assert.ok(ways >= (PART ? 100 : 500), `${ways} ways`);
});

test('under sailing boats every change leaves them a way, or is refused', () => {
  const pick = chance(13);
  const changes = PART ? 60 : 250;
  let done = 0;
  for (let face = 0; face < 4; face++) {
    const { park, lake: [x, y, w, h], quay } = quayPark(face);
    assert.ok(quay, `a quay that looks ${face}`);
    for (let n = 0; n < changes; n++) {
      const tiles = pick(3) ? block(x - 2 + pick(w + 3), y - 2 + pick(h + 3), 1 + pick(3), 1 + pick(2))
        : block(x - 2 + pick(w + 4), y - 2 + pick(h + 4), pick(2) ? 1 : 5 + pick(4), 1).concat(block(x + pick(w), y - 2, 1, h + 4));
      const what = /** @type {const} */ (['water', 'water', 'dry', 'path', 'unpath'])[pick(5)];
      const text = packPark(park.state);
      const answer = park.ask({ do: what, tiles }, 0);
      if (!answer.ok) assert.equal(packPark(park.state), text);
      else done++;
      assert.equal(park.state.rides.filter((ride) => ride.boats && ride.until === undefined).length, 1, `${face}, change ${n}: the quay`);
      sound(park, `face ${face}, change ${n}: ${what} ${tiles.join()}`);
    }
  }
  assert.ok(done > changes, `${done} changes done`);
});

test('two quays on one water each have a round of their own; on the same round the second is refused', () => {
  const park = createPark(newState('free'));
  const [x, y] = /** @type {[number, number]} */ (spot(park, 10, 8, [0, 0, 0, 0]));
  const quayAt = (px) => park.ask({ do: 'ride', kind: 'lily-boats', x: px, y: y + 5, face: 0 }, 0);
  /* Two ponds with a stream of one tile between them: boats do not come round in a stream. */
  assert.ok(park.ask({ do: 'water', tiles: [...block(x, y, 4, 4), ...block(x + 4, y + 1, 2, 1), ...block(x + 6, y, 4, 4)] }, 0).ok);
  assert.ok(quayAt(x + 2).ok);
  /* Asked for where one lies already, the park knows where else it can go: on the other pond. */
  const spot2 = park.quayFor('lily-boats', x + 2, y + 5);
  assert.ok(spot2 && spot2.x > x + 3, JSON.stringify(spot2));
  assert.ok(quayAt(x + 8).ok);
  sound(park, 'two quays on two ponds with a stream');
  assert.deepEqual(park.state.rides.filter((ride) => ride.boats).map((ride) => ride.boats.way.length), [12, 12]);
  park.undo();
  /* The stream made as wide as the ponds: now both would sail one round. */
  const answer = park.ask({ do: 'water', tiles: block(x + 4, y, 2, 4) }, 0);
  assert.ok(answer.ok);
  assert.deepEqual(quayAt(x + 8), { ok: false, why: 'boats' });
  assert.equal(park.quayFor('lily-boats', x + 8, y + 5), null, 'and nowhere else');
});

test('a quay put down, taken away, a step back and a step forward, in every order', () => {
  const long = PART ? 3 : 4;
  const asks = ['put', 'take', 'wider', 'undo', 'redo'];
  for (let n = 0; n < asks.length ** long; n++) {
    const park = createPark(newState('free'));
    const [x, y] = /** @type {[number, number]} */ (spot(park, 10, 8, [0, 0, 0, 0]));
    assert.ok(park.ask({ do: 'water', tiles: loop(x, y, 6, 4) }, 0).ok);
    const run = Array.from({ length: long }, (_, i) => asks[Math.floor(n / asks.length ** i) % asks.length]);
    const quay = () => park.state.rides.find((ride) => ride.boats && ride.until === undefined);
    for (const [i, what] of run.entries()) {
      const at = 100 + 40 * i;
      const where = `${run.slice(0, i + 1).join(' ')}`;
      const there = Boolean(quay());
      const place = { do: /** @type {const} */ ('ride'), kind: 'lily-boats', x: x + 2, y: y + 5, face: /** @type {const} */ (0) };
      if (what === 'put') assert.equal(park.ask(place, at).ok, !there && Boolean(park.state.water), where);
      else if (what === 'take') {
        if (quay()) assert.ok(park.ask({ do: 'remove', id: quay().id }, at).ok, where);
      } else if (what === 'wider') park.ask({ do: 'water', tiles: loop(x, y, 9, 4) }, at);
      else park[what]();
      sound(park, where);
    }
    const end = packPark(park.state);
    comesBack(park, run.join(' '));
    let back = 0;
    while (park.undo()) back++;
    sound(park, `${run.join(' ')}, all back`);
    for (let i = 0; i < back; i++) assert.ok(park.redo());
    assert.equal(packPark(park.state), end, `${run.join(' ')}, all forward`);
  }
});

test('water that boats sail on stays: its quay has to be taken away first', () => {
  const { park, lake: [x, y, w, h], quay } = quayPark(0, 6, 5);
  const sailed = park.state.rides.find((ride) => ride.id === quay).boats.way;
  const text = packPark(park.state);
  for (const tile of sailed) {
    const answer = park.ask({ do: 'dry', tiles: [tile] }, 100);
    assert.equal(answer.ok, false, `dried under the boats at ${tile}`);
  }
  assert.equal(packPark(park.state), text);
  assert.ok(park.ask({ do: 'remove', id: quay }, 100).ok);
  assert.ok(park.ask({ do: 'dry', tiles: block(x, y, w, h) }, 110).ok, 'and then it can go');
});

test('a path over boats climbs on ramps in all four directions, and nothing joins at their side', () => {
  for (const step of [1, N]) {
    const [path, sailed, held] = [new Uint8Array(TILES), new Uint8Array(TILES), new Uint8Array(TILES)];
    const mid = 30 * N + 30;
    for (let i = -3; i <= 3; i++) path[mid + i * step] = 1;
    sailed[mid] = sailed[mid + step] = 1;
    const found = bridgesOf({ path, sailed, held });
    assert.deepEqual([found.bad, found.arch[mid], found.arch[mid + step], found.ramp[mid - step], found.ramp[mid + 2 * step]],
      [[], step === 1 ? 1 : 2, step === 1 ? 1 : 2, step, -step]);
    path[mid - step + (step === 1 ? N : 1)] = 1;
    assert.deepEqual(bridgesOf({ path, sailed, held }).bad, [mid, mid + step], 'a path at the side of a ramp');
  }
  for (let face = 0; face < 4; face++) {
    const { park, lake: [x, y, w, h] } = quayPark(face);
    /* A path from bank to bank, straight across the lake, clear of the quay. */
    const down = face % 2 === 0;
    const line = down ? block(x + 2, y - 2, 1, h + 3) : block(x - 2, y + 1, w + 3, 1);
    const sailed = park.state.rides.find((ride) => ride.boats).boats.way;
    const answer = park.ask({ do: 'path', tiles: line }, 0);
    if (!answer.ok) {
      assert.equal(answer.why, 'bridge', `face ${face}`);
      continue;
    }
    sound(park, `face ${face}`);
    const side = line.find((tile) => !sailed.includes(tile) && sailed.includes(tile + (down ? N : 1)));
    const joined = park.ask({ do: 'path', tiles: [side - (down ? 1 : N)] }, 0);
    assert.equal(joined.ok, false, `face ${face}: beside a ramp`);
  }
});

test('water is saved in keys of its own, and what an older version built on it stays', () => {
  const { park, lake: [x, y, w] } = quayPark(0);
  comesBack(park, 'a lake with a quay');
  park.ask({ do: 'dry', tiles: block(x, y, 1, 1) }, 300);
  comesBack(park, 'after the sun went on');
  const data = JSON.parse(packPark(park.state));
  assert.ok(data.W && data.WR && data.WD === park.state.day, JSON.stringify(data));
  assert.ok(!data.R.includes(data.WR), 'an older version does not see the quay');
  /* The day after: what was gone yesterday is gone, the rest is there from the morning. */
  const next = readPark(JSON.stringify({ ...data, d: data.d + 1 }));
  assert.ok([...next.water.values()].every((stay) => stay.opens === 0 && stay.until === undefined));
  sound(createPark(next), 'the next day');
  /* An older version puts a tree on the water: the tree stays. */
  const other = createPark(newState());
  other.ask({ do: 'thing', kind: 'tree', x: x + w - 1, y }, 0);
  const tree = JSON.parse(packPark(other.state));
  assert.ok(tree.T, 'the tree stands where the lake is');
  const onWater = readPark(JSON.stringify({ ...data, K: tree.K, R: '', T: tree.T }));
  assert.equal(onWater.things.length, 1);
  assert.equal(onWater.water.get(onWater.things[0].tile)?.until ?? 0, 0, 'no water under the tree');
  sound(createPark(onWater), 'a tree on the water');
  /* One that filled the water up to nothing: the quay waits in the text, and is written back. */
  const dried = readPark(JSON.stringify({ ...data, W: '' }));
  assert.equal(dried.rides.filter((ride) => ride.boats).length, 0);
  assert.ok(dried.kept?.some((text) => text.startsWith('["WR"')));
  const again = JSON.parse(packPark(dried));
  assert.equal(again.WR.split(';').length, 1);
  assert.equal(readPark(JSON.stringify({ ...again, W: data.W })).rides.filter((ride) => ride.boats).length, 1, 'and comes back');
});

test('a morning keeps water and quay, and the day knows from when each tile is wet', () => {
  const { park, lake: [x, y] } = quayPark(2);
  park.ask({ do: 'dry', tiles: block(x, y, 1, 1) }, 200);
  park.ask({ do: 'water', tiles: block(x, y, 1, 1) }, 400);
  assert.deepEqual(park.dayInput().water.find(([tile]) => tile === y * N + x), [y * N + x, 0]);
  park.morning('plain');
  assert.equal(park.canUndo, false);
  assert.equal(park.state.rides.filter((ride) => ride.boats).length, 1);
  assert.ok([...park.state.water.values()].every((stay) => stay.opens === 0 && !stay.before && stay.until === undefined));
  sound(park, 'the morning');
  comesBack(park, 'the morning');
});

test('water is answered at once', () => {
  const park = createPark(richState());
  const grid = gridOf(park.state, park.world);
  const lake = Array.from({ length: TILES }, (_, tile) => tile).filter((tile) => grid.pours(tile)).slice(0, 150);
  assert.equal(lake.length, 150);
  const time = (times, run) => {
    const began = process.cpuUsage();
    for (let i = 0; i < times; i++) run(i);
    const used = process.cpuUsage(began);
    return (used.user + used.system) / 1000 / times;
  };
  const could = time(100, () => park.can({ do: 'water', tiles: lake }));
  const laid = time(50, () => {
    assert.ok(park.ask({ do: 'water', tiles: lake }, 0).ok);
    park.undo();
  });
  const quay = quayPark(0).park;
  const pick = chance(5);
  const sailing = time(100, () => quay.can(/** @type {any} */ (waterAsk(quay, pick))));
  const plain = time(100, () => quay.can(/** @type {any} */ (randomAsk(quay, pick))));
  console.log(`# can ${could.toFixed(2)} ms, 150 tiles laid and undone ${laid.toFixed(2)} ms,`
    + ` with boats ${sailing.toFixed(2)} ms, any ask ${plain.toFixed(2)} ms, ${BOAT} stands for the boats`);
  assert.ok(could < 8 && laid < 20 && sailing < 12, 'far over the 4 ms and 10 ms that are asked');
});
