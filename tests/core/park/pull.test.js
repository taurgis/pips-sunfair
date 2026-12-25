/** @file Pulling a hill of a coaster: the line stays, the height follows, and what rode before stays. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makePark as makeDay } from '../../../tools/clip/parks.mjs';
import { readTrack } from '../../../src/core/coaster/index.js';
import { planDay } from '../../../src/core/day/index.js';
import { createPark } from '../../../src/core/park/index.js';
import { FILLS, makePark, openTiles } from '../../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../../tools/coaster/strokes.mjs';

/** A park with a coaster drawn in it, whose hill `hill` can go `by`. */
function parkWith(hill, by) {
  const [, fill] = FILLS.entries().next().value;
  for (let i = 0; i < 40; i++) {
    const state = makePark(1, fill.rides, fill.things).state;
    const park = createPark({ ...state, cart: Math.max(1, state.cart), known: [...new Set([...state.known, 'coaster'])] });
    const answer = park.ask({ do: 'track', line: stroke(i, openTiles(park), KINDS[i % KINDS.length]) }, 0);
    if (!answer.ok) continue;
    const [id] = answer.made;
    if (park.can({ do: 'hill', id, hill, by }).ok) return { park, id };
  }
  return assert.fail(`no drawn coaster whose hill ${hill} goes ${by}`);
}

const coasters = (park) => park.state.rides.filter((ride) => ride.track && ride.until === undefined);
const flat = (points) => points.filter((_, i) => i % 3 !== 2);

for (const [hill, by] of /** @type {[number, number][]} */ ([[0, 1], [0, -1], [1, 0.75], [1, -0.75]])) {
  test(`hill ${hill} goes ${by > 0 ? 'higher' : 'lower'} over the same line, and undo gives it back`, () => {
    const { park, id } = parkWith(hill, by);
    const [before] = coasters(park);
    const old = readTrack(before.track.points);
    const answer = park.ask({ do: 'hill', id, hill, by }, 0);
    assert.ok(answer.ok);
    const [after] = coasters(park);
    const now = readTrack(after.track.points);
    assert.deepEqual(flat(after.track.points), flat(before.track.points), 'the line on the ground stays');
    const moved = hill ? now.hills[hill].height - old.hills[hill].height : now.top - old.top;
    assert.ok(moved * by > 0, `it went ${moved}`);
    assert.equal(after.track.round, now.data.round, 'its round is as long as the new track takes');
    assert.equal(after.id, id, 'nothing of today had happened yet: the same coaster');
    assert.ok(park.undo());
    assert.deepEqual(coasters(park)[0].track, before.track);
  });
}

test('a hill pulled at midday leaves the morning as it was', () => {
  const { park, id } = parkWith(0, 1);
  const [before] = coasters(park);
  const answer = park.ask({ do: 'hill', id, hill: 0, by: 1 }, 600);
  assert.ok(answer.ok);
  const old = park.state.rides.find((ride) => ride.id === id);
  assert.equal(old.until, 600);
  assert.deepEqual(old.track, before.track);
  const [after] = coasters(park);
  assert.notEqual(after.id, id);
  assert.equal(after.opens, 600);
});

test('a hill that cannot move says no and changes nothing', () => {
  const { park, id } = parkWith(0, 1);
  const before = park.state;
  assert.deepEqual(park.ask({ do: 'hill', id, hill: 9, by: 1 }, 0), { ok: false, why: 'no-room' });
  assert.deepEqual(park.ask({ do: 'hill', id: 999, hill: 0, by: 1 }, 0), { ok: false, why: 'no-room' });
  assert.equal(park.state, before);
});

test('a ride that nobody is in gives its place at the very tick: also while the sun stands still', () => {
  /* So early that nobody is through the gate yet. */
  const t = 3;
  const day = makeDay({ rides: 4, day: 2 });
  const [ride] = day.rides;
  day.rides.push({ ...ride, id: 900, opens: t });
  ride.until = t;
  const plan = planDay(day).result();
  assert.equal(plan.stands(ride.id)[1], t);
  assert.equal(plan.stands(900)[0], t);
});
