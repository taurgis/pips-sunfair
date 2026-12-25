/** What lights up on the paths is what the day goes by: the same field and the same limit for every quarter of every path. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { planDay } from '../../../src/core/day/index.js';
import { createReach, reachesFor } from '../../../src/core/day/reach.js';
import { BENCH_REACH, FIRST_DAY_PATIENCE, PATIENCE } from '../../../src/core/day/rules.js';
import { buildSim } from '../../../src/core/day/sim.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { yardTiles } from '../../../src/core/park/stays.js';
import { worldOf } from '../../../src/core/world/index.js';
import { makePark } from '../../../tools/clip/parks.mjs';

const world = worldOf('home');
const NOON = 500;

function simOf(input) {
  const making = buildSim(input);
  let step = making.next();
  while (!step.done) step = making.next();
  return step.value;
}

test('a stall and a bench light up the paths from where a visitor would still go there, and no other', () => {
  for (const day of [1, 8]) {
    const input = makePark({ rides: 5, things: { icecream: 2, drinks: 1, toilet: 1, bench: 3 }, seed: 3, day });
    const sim = simOf(input);
    const reach = createReach(input, world);
    const far = (day === 1 ? FIRST_DAY_PATIENCE : PATIENCE).reach;
    const goals = [
      ...sim.stalls.map((run) => ({ thing: run.thing, limit: far, fields: [run.goal] })),
      ...sim.benches.map((run) => ({ thing: run.thing, limit: BENCH_REACH, fields: run.seats.map((seat) => seat.goal) })),
    ];
    assert.equal(goals.length, 7);
    let lit = 0;
    let dark = 0;
    for (const { thing, limit, fields } of goals) {
      const shown = reach(thing, NOON);
      const steps = fields.map((goal) => sim.fields(goal, NOON));
      for (let tile = 0; tile < 4096; tile++) {
        if (!sim.ground.open(tile, NOON)) continue;
        const every = [0, 1, 2, 3].every((q) => Math.min(...steps.map((field) => field[tile * 4 + q])) <= limit);
        assert.equal(shown[tile] === 1, every, `${thing.kind} on day ${day}, tile ${tile}`);
        if (every) lit++;
        else dark++;
      }
    }
    assert.ok(lit > 100 && dark > 100, `${lit} lit, ${dark} not`);
  }
});

test('where a bin lights up the path no paper falls', () => {
  let drops = 0;
  let wrong = 0;
  for (let seed = 0; seed < 12; seed++) {
    const input = makePark({ rides: 6, things: { icecream: 3, chips: 2, drinks: 1, bin: 4 }, seed, day: 9 });
    const reach = createReach(input, world);
    const bins = input.things.filter((thing) => thing.kind === 'bin').map((bin) => reach(bin, NOON));
    for (const { x, y } of planDay(input).result().litter) {
      drops++;
      if (bins.some((bin) => bin[Math.floor(y) * 64 + Math.floor(x)])) wrong++;
    }
  }
  // Who only comes in over the very corner of the last tile may still drop it: one in some thousands.
  assert.ok(drops > 800 && wrong <= drops / 500, `${wrong} of ${drops}`);
});

test('the yard of a ride lights up with the path that its visitors leave by', () => {
  const input = makePark({ rides: 5, things: { toilet: 1, bin: 6 }, seed: 1, day: 8 });
  const reach = createReach(input, world);
  const toilet = reach(input.things.find((thing) => thing.kind === 'toilet'), NOON);
  assert.ok(input.rides.some((ride) => yardTiles(ride).every((tile) => toilet[tile] === 1)));
  const gone = createReach({ ...input, rides: input.rides.map((ride) => ({ ...ride, until: 100 })) }, world);
  const later = gone(input.things.find((thing) => thing.kind === 'toilet'), NOON);
  assert.ok(input.rides.every((ride) => yardTiles(ride).every((tile) => later[tile] !== 1)), 'no yard of a ride that is gone');
});

test('the path that grows along with a stall counts before it is laid', () => {
  const park = createPark({ ...newState(), day: 8, open: ['meadow', 'garden'] });
  assert.ok(park.ask({ do: 'ride', kind: 'carousel', x: 27, y: 52 }, 0).ok, 'a ride brings friends along for the stalls');
  const asks = [];
  for (let x = 18; x < 48; x += 4) for (let y = 34; y < 60; y += 4) asks.push({ do: 'thing', kind: 'icecream', x, y });
  const grows = asks.map((what) => ({ what, can: park.can(what) })).filter(({ can }) => can.ok && can.ways.length);
  assert.ok(grows.length, 'somewhere a path grows');
  const reach = createReach(park.dayInput(), park.world);
  for (const { what, can } of grows) {
    const before = reach(can.stands, 0, can.ways);
    assert.ok(before.filter((value) => value === 1).length > can.ways.length, 'it reaches the park');
    const answer = park.ask(what, 0);
    const after = createReach(park.dayInput(), park.world)(park.state.things.find((thing) => thing.id === answer.made[0]), 0);
    assert.deepEqual(before, after, 'and just as far once it stands');
    park.undo();
  }
});

test('only what helps by being near reaches anything', () => {
  assert.deepEqual(['icecream', 'toilet', 'bench', 'bin', 'tulip', 'lamp', 'tree', undefined].map(reachesFor),
    ['hungry', 'toilet', 'sit', 'paper', null, null, null, null]);
});
