/** What the card of a ride or stall says, counted in a real day. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { aboutOf, readVisits, sameOnes, tellsOf } from '../../src/app/about-card.js';
import { lookPark } from '../../src/app/look.js';
import { planDay } from '../../src/core/day/index.js';
import { createPark, newState, packPark, readPark } from '../../src/core/park/index.js';
import { setShut } from '../../src/core/park/friends.js';
import { draftOf } from '../../src/core/park/stays.js';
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

/** A park of day five with two carousels. */
function two() {
  const state = Object.assign(newState('home'), { day: 5, cart: 6 });
  const park = createPark(state);
  const put = (x, y, t = 0) => {
    const answer = park.ask({ do: 'ride', kind: 'carousel', x, y }, t);
    assert.ok(answer.ok);
    return answer.made[0];
  };
  const move = (id, x, y, t) => {
    const answer = park.ask({ do: 'move', id, x, y }, t);
    assert.ok(answer.ok);
    assert.notEqual(answer.made[0], id);
    return answer.made[0];
  };
  return { park, put, move, a: put(28, 52), b: put(39, 59) };
}

/** What the card of `id` counts together, in this park. */
const joined = (park, id) => sameOnes([...park.state.rides, ...park.state.things], id);

test('two of a kind moved at the same moment keep their own guests, also after saving', () => {
  const { park, move, a, b } = two();
  const [a2, b2] = [move(a, 30, 50, 500), move(b, 41, 57, 500)];

  assert.deepEqual(joined(park, a2), [a2, a]);
  assert.deepEqual(joined(park, b2), [b2, b]);
  const again = createPark(readPark(packPark(park.state)));
  assert.deepEqual(joined(again, a2), [a2, a]);
  assert.deepEqual(joined(again, b2), [b2, b]);
});

test('one that is built the moment another goes is new, with nobody on its card', () => {
  const { park, put, a, b } = two();
  assert.ok(park.ask({ do: 'remove', id: a }, 500).ok);
  const fresh = put(28, 52, 500);

  assert.deepEqual(joined(park, fresh), [fresh]);
  assert.deepEqual(joined(park, b), [b]);
});

test('the sun turned back over a move leaves no hole in what is joined, and the next morning nothing is', () => {
  const { park, move, a } = two();
  const a2 = move(a, 30, 50, 500);
  const a3 = move(a2, 28, 46, 800);
  assert.deepEqual(joined(park, a3), [a3, a2, a]);
  // Before the second move, the one in between was never there.
  park.turnedTo(400);
  assert.deepEqual(joined(park, a3), [a3, a]);
  // No day knows where a ride came from.
  assert.ok(park.dayInput().rides.every((ride) => !('was' in ride)));
  park.morning('plain');
  assert.ok(park.state.rides.every((ride) => ride.was === undefined));
});

test('a stall that shuts during the day keeps its guests', () => {
  const { park } = two();
  assert.ok(park.ask({ do: 'thing', kind: 'icecream', x: 28, y: 60 }, 0).ok);
  const draft = draftOf(park.state);
  const [stall] = draft.things.filter((thing) => thing.kind === 'icecream');
  setShut(draft, stall, true, 500);
  const after = draft.things.find((thing) => thing.kind === 'icecream' && thing.until === undefined);

  assert.deepEqual(sameOnes([...draft.rides, ...draft.things], after.id), [after.id, stall.id]);
});

test('there is a card for what somebody comes to, not for a bin, a bench or a tree', () => {
  assert.deepEqual(['carousel', 'elephant', 'coaster', 'chips', 'toilet', 'bin', 'bench', 'tree'].map(tellsOf),
    [true, true, true, true, true, false, false, false]);
});
