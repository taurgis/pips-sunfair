/** What the card of a ride or stall says, counted in a real day. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { aboutOf, readVisits, sameOnes, tellsOf } from '../../src/app/about-card.js';
import { lookPark } from '../../src/app/look.js';
import { planDay } from '../../src/core/day/index.js';
import { DAY_TICKS } from '../../src/shared/clock.js';

const park = lookPark();
const plan = planDay(park.dayInput()).result();
const visits = readVisits(plan);
const stood = [...park.state.rides, ...park.state.things];
const about = (one, t) => aboutOf({ plan, visits, ids: sameOnes(stood, one.id), kind: one.kind, t });
const told = stood.filter((one) => tellsOf(one.kind));

test('every number is of this day so far, and a face, a heart or a need is one guest', () => {
  assert.ok(told.length > 30);
  let all = 0;
  for (const one of told) {
    let before = 0;
    for (const t of [0, 200, 640.5, 1100, DAY_TICKS]) {
      const card = about(one, t);
      const came = new Set();
      let line = 0;
      for (let n = 0; n < plan.count; n++) {
        for (const leg of plan.visitor(n).legs) {
          if (leg.at !== one.id) continue;
          if ((leg.kind === 'ride' || leg.kind === 'stall') && leg.to <= t) came.add(n);
          if (leg.kind === 'queue' && leg.from <= t && t < leg.to) line += 1;
        }
      }
      assert.equal(card.guests, came.size, `${one.kind} at ${t}`);
      assert.equal(card.line, line);
      assert.ok(card.guests >= before, 'what was, stays');
      before = card.guests;
      all += card.guests;
      assert.equal(card.faces.length, Math.min(5, card.guests));
      assert.ok(card.faces.every(({ n }) => came.has(n)));
      const missed = card.needs.reduce((sum, { count }) => sum + count, 0);
      assert.ok(card.glad + missed <= card.guests && card.needs.length <= 2);
      if (card.needs.length < 2) assert.equal(card.glad + missed, card.guests);
    }
  }
  assert.ok(all > 500, 'there was a day to count');
});

test('before anybody came there is nothing to tell', () => {
  const card = about(told[0], 0);
  assert.deepEqual([card.guests, card.glad, card.faces, card.needs, card.most], [0, 0, [], [], null]);
});

test('a ride that was moved or turned today keeps its guests, and another of its kind keeps its own', () => {
  const list = [
    { id: 1, kind: 'carousel', opens: 0, until: 100 }, { id: 2, kind: 'carousel', opens: 0 }, { id: 3, kind: 'teacups', opens: 0, until: 100 },
    { id: 4, kind: 'carousel', opens: 100, until: 300 }, { id: 5, kind: 'carousel', opens: 300 },
  ];
  assert.deepEqual(sameOnes(list, 5), [5, 4, 1]);
  assert.deepEqual(sameOnes(list, 2), [2]);
  assert.deepEqual(sameOnes(list, 9), []);
});

test('there is a card for what somebody comes to, not for a bin, a bench or a tree', () => {
  assert.deepEqual(['carousel', 'elephant', 'coaster', 'chips', 'toilet', 'bin', 'bench', 'tree'].map(tellsOf),
    [true, true, true, true, true, false, false, false]);
});
