import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, planDay, unpack } from '../../../src/core/day/index.js';
import { makePark } from '../../../tools/clip/parks.mjs';

/** A plan of a small park with rides and food. */
const park = () => makePark({ rides: 4, things: { icecream: 3 }, day: 1 });
const plan = planDay(park()).result();
const spot = () => /** @type {any} */ ({});

test('visitors come in, ride, eat and go home', () => {
  assert.ok(plan.count >= 60, `${plan.count} visitors`);
  const score = plan.score();
  assert.ok(score.rode > plan.count * 0.9, `${score.rode} of ${plan.count} rode`);
  const kinds = new Set();
  for (let n = 0; n < plan.count; n++) for (const leg of plan.visitor(n).legs) kinds.add(leg.kind);
  for (const kind of ['walk', 'queue', 'ride', 'stall']) assert.ok(kinds.has(kind), kind);
  assert.ok(plan.friends.length >= 1);
});

test('the legs of everybody follow each other without a gap, and nobody takes more than half a tile a tick', () => {
  const at = spot();
  for (let n = 0; n < plan.count; n++) {
    const { legs } = plan.visitor(n);
    for (let i = 1; i < legs.length; i++) assert.equal(legs[i].from, legs[i - 1].to, `visitor ${n}, leg ${i}`);
    let last = null;
    for (let t = 0; t <= 1200; t++) {
      if (!plan.where(n, t, at)) continue;
      if (last && at.doing !== 'ride' && last.doing !== 'ride') {
        const far = Math.sqrt((at.x - last.x) * (at.x - last.x) + (at.y - last.y) * (at.y - last.y));
        assert.ok(far <= 0.501, `visitor ${n} at ${t}: ${far}`);
      }
      last = { x: at.x, y: at.y, doing: at.doing };
    }
  }
});

test('the same park gives the same day, also after it went to the page and back', () => {
  const again = planDay(park()).result();
  assert.deepEqual(pack(again), pack(plan));
  const sent = unpack(structuredClone(pack(plan)));
  const a = spot();
  const b = spot();
  for (let n = 0; n < plan.count; n += 7) {
    for (let t = 0; t <= 1200; t += 13.5) assert.deepEqual(sent.where(n, t, b), plan.where(n, t, a));
  }
});

test('first in line gets on first', () => {
  const rides = new Map();
  for (let n = 0; n < plan.count; n++) {
    for (const leg of plan.visitor(n).legs) {
      if (leg.kind !== 'queue' || !leg.steps) continue;
      const list = rides.get(leg.at) ?? [];
      list.push({ joined: leg.steps[0][0], left: leg.to });
      rides.set(leg.at, list);
    }
  }
  for (const list of rides.values()) {
    list.sort((a, b) => a.joined - b.joined);
    for (let i = 1; i < list.length; i++) assert.ok(list[i].left >= list[i - 1].left - 16, 'nobody gets on a round before somebody who came first');
  }
});

test('a ride that is put down during the day changes nothing before that moment', () => {
  const before = park();
  const after = makePark({ rides: 4, things: { icecream: 3 }, day: 1 });
  const more = makePark({ rides: 5, things: { icecream: 3 }, day: 1 });
  const ids = new Set(after.rides.map((r) => `${r.x},${r.y}`));
  const apart = (r, o) => r.x >= o.x + 3 || o.x >= r.x + 3 || r.y >= o.y + 4 || o.y >= r.y + 4;
  const added = more.rides.find((r) => !ids.has(`${r.x},${r.y}`) && after.rides.every((o) => apart(r, o)));
  assert.ok(added);
  after.rides.push({ ...added, id: 99, opens: 600 });
  after.paths = [...new Map([...after.paths, ...more.paths].map((p) => [p[0], p])).values()];
  const then = planDay(before).result();
  const now = planDay(after).result();
  const a = spot();
  const b = spot();
  // `k`, how far somebody is through a leg, may change: a walk can be turned aside later.
  const seen = (w) => w && { ...w, k: 0 };
  /* At the very tick of the change somebody may think again, but stands where they would have stood. */
  const there = (w) => w && [w.x, w.y];
  for (let n = 0; n < then.count; n++) {
    for (let t = 0; t < 600; t++) assert.deepEqual(seen(now.where(n, t, b)), seen(then.where(n, t, a)), `visitor ${n} at ${t}`);
    assert.deepEqual(there(now.where(n, 600, b)), there(then.where(n, 600, a)), `visitor ${n} at 600`);
  }
});

test('on the first day one stall keeps most of them happy, and a rabbit has soon missed its food', () => {
  for (const seed of [0, 1]) {
    const first = (stalls) => planDay(makePark({ rides: 3, things: { icecream: stalls }, day: 1, seed })).result();
    const rabbit = (day) => day.troubles.find((t) => t.need === 'hungry' && day.visitor(t.visitor).animal === 'rabbit');
    const none = first(0);
    const tick = rabbit(none)?.tick ?? 0;
    assert.ok(tick >= 30 && tick <= 130, `a rabbit at ${tick}`);
    const one = first(1);
    assert.ok(one.score().happy >= 0.8 * one.count, `${one.score().happy} of ${one.count} happy`);
  }
});

test('a ride with a track takes as long as its train is under way, and the doors', () => {
  const input = makePark({ rides: 6, things: {}, day: 8 });
  const coaster = input.rides.find((ride) => ride.kind === 'coaster');
  assert.ok(coaster, 'a coaster in the park');
  /* A very long one: it is still ridden. */
  coaster.track = { points: [], round: 280, low: [] };
  const day = planDay(input).result();
  const legs = [];
  for (let n = 0; n < day.count; n++) legs.push(...day.visitor(n).legs.filter((leg) => leg.kind === 'ride' && leg.at === coaster.id));
  assert.ok(legs.length > 0);
  for (const leg of legs) assert.ok(leg.to - leg.from >= 291, `${leg.to - leg.from} ticks`);
  /* Seats 0 and 1 share a car, 0 on the far side: the one in 1 sets off first. */
  const off = new Map();
  for (let n = 0; n < day.count; n++) {
    const all = day.visitor(n).legs;
    all.forEach((leg, i) => {
      if (leg.kind === 'ride' && leg.at === coaster.id && all[i + 1]) off.set(`${leg.round} ${leg.place}`, all[i + 1].from);
    });
  }
  let cars = 0;
  for (const [seat, far] of off) {
    const [round, place] = seat.split(' ').map(Number);
    const near = place % 2 === 0 ? off.get(`${round} ${place + 1}`) : undefined;
    if (near === undefined) continue;
    cars++;
    assert.ok(near < far, `round ${round}, seat ${place + 1} leaves at ${near}, seat ${place} at ${far}`);
  }
  assert.ok(cars > 0, 'a car with two in it');
});
