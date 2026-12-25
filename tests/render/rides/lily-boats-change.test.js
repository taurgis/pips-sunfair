import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, newState } from '../../../src/core/park/index.js';
import { planDay } from '../../../src/core/day/index.js';
import lily from '../../../src/render/rides/lily-boats.js';
import { lasting } from '../../../src/shared/clock.js';
import { block, spot } from '../../core/park/water.js';

const roundAt = (rounds, t) => rounds.findIndex((round) => round.from <= t && t < round.to);

/** A lake with a quay on its south bank, grass round it for it to grow, and a day with visitors. */
function parkWithBoats() {
  const state = newState('home');
  state.day = 12;
  state.known.push('coaster', 'lily-boats');
  const park = createPark(state);
  const [x, y] = /** @type {[number, number]} */ (spot(park, 6, 5, [1, 2, 1, 4]));
  assert.ok(park.ask({ do: 'water', tiles: block(x, y, 6, 5) }, 0).ok);
  assert.ok(park.ask({ do: 'ride', kind: 'lily-boats', x: x + 2, y: y + 6, face: 0 }, 0).ok);
  /* Each piece makes the way of the boats another one: bulges to the north, then west and east, then further north. */
  const bulges = [
    ...[0, 2, 4].map((a) => block(x + a, y - 1, 2, 1)),
    ...[0, 2].flatMap((b) => [block(x - 1, y + b, 1, 2), block(x + 6, y + b, 1, 2)]),
    ...[0, 2, 4].map((a) => block(x + a, y - 2, 2, 1)),
  ];
  return { park, bulges };
}

/** The quays of the park as the screen keeps them, one for every way it had, with the day. */
function stands(park) {
  const plan = planDay(park.dayInput()).result();
  return park.state.rides.filter((ride) => ride.boats).map((ride) => {
    const there = plan.input.rides.some((other) => other.id === ride.id) ? plan.stands(ride.id) : null;
    return { ride, rounds: plan.rounds(ride.id), from: there?.[0] ?? ride.opens, to: lasting(there?.[1] ?? ride.until), show: lily.of(ride) };
  });
}

/** Where the two boats are drawn at tick t. */
function boatsAt(list, t) {
  const there = list.filter((one) => one.from <= t && t < one.to);
  assert.equal(there.length, 1, `one quay at ${t.toFixed(2)}: ${there.map((one) => `${one.from}-${one.to}`)}`);
  const [{ rounds, show }] = there;
  const i = roundAt(rounds, t);
  const k = i < 0 ? -1 : show.time(rounds[i], t);
  const { ride } = there[0];
  return show.parts(k, i, true, t).filter((part) => part.model === 'lily-boat').map((part) => [ride.x + part.x, ride.y + part.y]);
}

test('a way changed ten times with boats out: nobody jumps', () => {
  const { park, bulges } = parkWithBoats();
  assert.equal(bulges.length, 10);
  let t = 0;
  /* Twice while the same boats are out: a way that no boat ever sailed makes room for the next. */
  for (let change = 0; change < 10; change += 2) {
    const round = stands(park).flatMap((one) => one.rounds).filter((one) => one.from >= t + 2 && one.from < 1170).sort((a, b) => a.from - b.from)[0];
    assert.ok(round, `change ${change}: boats go out after ${t}`);
    for (const [j, tiles] of bulges.slice(change, change + 2).entries()) {
      t = Math.round(round.from + (round.to - round.from) * 0.3) + 4 * j;
      const answer = park.ask({ do: 'water', tiles }, t);
      assert.ok(answer.ok, `change ${change + j}: ${JSON.stringify(answer)}`);
      assert.equal(park.state.rides.filter((ride) => ride.boats).length, change + j + 2, `change ${change + j}: another way`);
    }
  }
  const list = stands(park);
  let before = null;
  for (let tick = 1; tick < 1199; tick += 0.05) {
    const boats = boatsAt(list, tick);
    if (before) boats.forEach(([bx, by], j) => assert.ok(Math.hypot(bx - before[j][0], by - before[j][1]) < 0.1, `boat ${j} jumps at ${tick.toFixed(2)}`));
    before = boats;
  }
});
