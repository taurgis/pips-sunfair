import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { benchFrame, binFrame, createStallShow, HANDED, shelterDrips, stepOf } from '../../../src/render/crowd/friends.js';
import { planDay } from '../../../src/core/day/index.js';
import { createPark, newState } from '../../../src/core/park/index.js';
import { AHEAD, turnDir } from '../../../src/shared/catalog/index.js';
import { N, xyOf } from '../../../src/shared/iso.js';
import { makePark } from '../../../tools/clip/parks.mjs';

/** The names of the pictures of every baked model. */
const frames = new Map();
const baked = new URL('../../../art/baked/', import.meta.url);
for (const set of readdirSync(baked)) {
  for (const file of readdirSync(new URL(`${set}/`, baked)).filter((f) => f.endsWith('.json'))) {
    const model = JSON.parse(readFileSync(new URL(`${set}/${file}`, baked), 'utf8'));
    frames.set(model.name, new Set(Object.keys(model.frames)));
  }
}

/** A painter that only writes down what it is given, and refuses a picture that does not exist. */
function recorder() {
  const put = [];
  const live = [];
  const ids = [];
  return {
    put, live, ids,
    painter: /** @type {any} */ ({
      id(model, frame, face = 0) {
        ids.push([model, face]);
        assert.ok(frames.get(model)?.has(frame), `no picture ${model} ${frame}`);
        return `${model} ${frame}`;
      },
      put: (id, x, height, y) => put.push({ id, x, height, y }),
      live: (x, y, how, paint, parts) => live.push(parts[0].model),
    }),
  };
}

const plan = planDay(makePark({ rides: 5, things: { icecream: 1, chips: 1, drinks: 1, toilet: 1 }, day: 3, seed: 1 })).result();

test('through a whole day every picture that the stalls ask for exists', () => {
  const show = createStallShow(plan);
  const seen = new Set();
  const sounds = [];
  for (let t = 0; t < 1200; t += 0.25) {
    const { painter, put } = recorder();
    show.draw(painter, t, { seconds: t * 0.6, sfx: (name) => sounds.push(name) });
    for (const { id } of put) seen.add(id);
  }
  const has = (start) => [...seen].some((id) => id.startsWith(start));
  for (const thing of plan.input.things) if (thing.kind !== 'toilet') assert.ok(has(`${thing.kind} gate0`) && has(`${thing.kind} lit`), thing.kind);
  for (const what of Object.values(HANDED)) assert.ok(has(`carried ${what}`), `${what} is never handed over`);
  assert.ok([...seen].some((id) => id.includes(' serve.')));
  // the warm light is there while a stall is open, and out when all have shut
  assert.ok(has('stall-light e'));
  const late = recorder();
  show.draw(late.painter, 1199, { seconds: 719 });
  assert.ok(!late.put.some(({ id }) => id.startsWith('stall-light')));
  assert.ok(sounds.includes('icecream') && sounds.includes('chips') && sounds.includes('drink'), sounds.join(' '));
});

test('a friend hands over once to each who buys, and the cone turns on the ice cream stall', () => {
  const show = createStallShow(plan);
  const stalls = plan.input.things.filter((thing) => thing.kind === 'icecream');
  const served = [];
  for (let n = 0; n < plan.count; n++) for (const leg of plan.visitor(n).legs) if (leg.kind === 'stall' && leg.at === stalls[0].id) served.push(leg);
  let count = 0;
  for (let t = 0; t < 1200; t += 0.2) {
    const { painter, live } = recorder();
    show.draw(painter, t, { seconds: t * 0.6, sfx: (name) => { if (name === 'icecream') count++; } });
    if (t > 1 && t < 1000) assert.ok(live.includes('icecream-cone'));
  }
  assert.ok(served.length > 5);
  assert.ok(count >= served.length * 0.7 && count <= served.length, `${count} hand overs for ${served.length} who bought`);
});

test('after the sun is dragged nothing is heard at once', () => {
  const show = createStallShow(plan);
  let heard = 0;
  for (const t of [100, 600, 250, 900, 30]) show.draw(recorder().painter, t, { sfx: () => heard++ });
  assert.equal(heard, 0);
});

test('a friend serves in order: bends down, scoops, holds out', () => {
  const steps = [];
  for (let k = 0; k < 1; k += 0.01) {
    const step = stepOf(k, 14);
    if (steps.at(-1) !== step) steps.push(step);
  }
  const at = (step) => steps.indexOf(step);
  assert.ok(at('d') < at('s') && at('s') < at('o'), steps.join(' '));
});

test('a friend without a stall walks about and sweeps, with pictures that exist, and only where one can see', () => {
  const untidy = planDay(makePark({ rides: 5, things: { icecream: 3 }, day: 8 })).result();
  assert.ok(untidy.friends.some((friend) => friend.at === undefined), 'nobody is free');
  const show = createStallShow(untidy);
  const nothing = { foot: () => false };
  const seen = new Set();
  for (let t = 0; t < 1200; t += 0.5) {
    const open = recorder();
    show.draw(open.painter, t, { calm: t % 2 === 0 });
    for (const { id } of open.put) seen.add(id.split(' ')[1].split('.')[0]);
    const shut = recorder();
    show.draw(shut.painter, t, { inView: nothing });
    assert.equal(shut.put.length, 0);
  }
  assert.ok(seen.has('sweep') && seen.has('walk'), [...seen].join(' '));
});

test('the small things have the pictures that are asked for', () => {
  for (const gate of [N, 1, -N, -1]) assert.ok(frames.get('bench').has(benchFrame({ kind: 'bench', tile: 500, gate: 500 + gate })));
  for (let s = 0; s < 40; s += 0.1) assert.ok(frames.get('bin').has(binFrame(s, false, 7)));
  assert.equal(binFrame(3, true), 'e');
  for (let s = 0; s < 2; s += 0.1) assert.ok(frames.get('shelter').has(shelterDrips(s, false)));
});

test('a stall that looks another way opens, and its friend and what they hand over stand on that side', () => {
  for (const face of /** @type {const} */ ([1, 2, 3])) {
    const state = newState();
    state.day = 3;
    state.cart = 5;
    const park = createPark(state);
    assert.ok(park.ask({ do: 'ride', kind: 'carousel', x: 40, y: 44 }, 0).ok);
    assert.ok(park.ask({ do: 'thing', kind: 'icecream', x: 34, y: 46, face }, 0).ok, `no room for ${face}`);
    const stall = park.state.things.find((thing) => thing.kind === 'icecream');
    const [x, y] = xyOf(stall.tile).map((n) => n + 0.5);
    const day = planDay(park.dayInput()).result();
    const show = createStallShow(day);
    let opened = 0;
    let handed = 0;
    for (let t = 100; t < 1000; t += 0.5) {
      const { painter, put, ids } = recorder();
      show.draw(painter, t, { seconds: t });
      if (!put.some(({ id }) => id === 'icecream lit')) continue;
      opened++;
      assert.ok(ids.some(([model, way]) => model === 'icecream' && way === face), 'the stall is asked for as it looks');
      // The stall's own friend comes first among those that are drawn: the others have no stall.
      const friend = put.find(({ id }) => id.startsWith('friend-'));
      const [ax, ay] = AHEAD[face];
      /* Behind the counter: a little ahead of the middle of the stall, the way it looks. */
      const along = (friend.x - x) * ax + (friend.y - y) * ay;
      assert.ok(along > 0.1 && along < 0.3, `face ${face}: the friend stands ${along.toFixed(2)} ahead`);
      for (const item of put.filter(({ id }) => id.startsWith('carried'))) {
        handed++;
        const [across, ahead] = turnDir([item.x - x, item.y - y], (4 - face) % 4);
        assert.ok(Math.abs(across) < 0.7 && ahead > 0 && ahead < 1, `face ${face}: handed over at ${across.toFixed(2)}, ${ahead.toFixed(2)}`);
      }
    }
    assert.ok(opened > 100 && handed > 0, `face ${face}: open ${opened}, handed ${handed}`);
  }
});
