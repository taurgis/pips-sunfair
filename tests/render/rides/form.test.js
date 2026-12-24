/** The form of a ride: soft starting and stopping, the moving part of a round, and the walk on and off. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  angleOf, directionFrame, GET_OFF, GET_ON, livePart, lotOf, movingOf, onRing, partList, place, rideShow, soft, speedOf, spinFrame, walk,
} from '../../../src/render/rides/form.js';
import { RIDES } from '../../../src/shared/catalog/index.js';

const spec = RIDES.carousel;
const near = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test('it starts and stops softly, and gets there', () => {
  near(soft(0, 0.2, 0.3), 0);
  near(soft(1, 0.2, 0.3), 1);
  let before = 0;
  let step = 0;
  for (let i = 1; i <= 1000; i++) {
    const now = soft(i / 1000, 0.2, 0.3);
    assert.ok(now >= before, 'never backwards');
    assert.ok(Math.abs(now - before - step) < 0.00002, `no jolt at ${i}`);
    step = now - before;
    before = now;
  }
  near(speedOf(0, 0.2, 0.3), 0);
  near(speedOf(0.5, 0.2, 0.3), 1);
  near(speedOf(1, 0.2, 0.3), 0);
});

test('it stands while its riders get on and off', () => {
  const round = { from: 100, to: 100 + 2 * 8 + 50 + GET_ON + GET_OFF, seats: Int16Array.from([0, 1, 2, 3, 4, 5, 6, 7]) };
  assert.deepEqual(movingOf(round), [100 + 16 + GET_ON, 100 + 16 + GET_ON + 50]);
});

test('a picture for every direction and every turn of a part', () => {
  assert.equal(directionFrame(0), 'd0');
  assert.equal(directionFrame(0.25), 'd4');
  assert.equal(directionFrame(-0.01), 'd0');
  assert.equal(directionFrame(0.999), 'd0');
  const names = ['0', '1', '2', '3'];
  assert.equal(spinFrame(0, 0.25, names), '0');
  assert.equal(spinFrame(0.25 / 4, 0.25, names), '1');
  assert.equal(spinFrame(0.25, 0.25, names), '0');
});

test('the walk goes from the gate to the seat, round the ride and never past what sticks out', () => {
  const way = { gate: [1.3, 1.38], ring: 1.27, floor: 0.2, avoid: 0.5 };
  for (let i = 0; i < 20; i++) {
    const seatAt = i / 20;
    const seat = [...onRing(seatAt, 0.9), 0.5, 0.25];
    const path = walk(way, seat);
    const at = [0, 0, 0, 0];
    let last = [...way.gate];
    let side = 0;
    for (let k = 0; k <= 400; k++) {
      path.at(k / 400, at);
      assert.ok(Math.hypot(at[0] - last[0], at[1] - last[1]) <= path.length / 400 + 1e-6, 'a step at a time');
      last = [at[0], at[1]];
      // On the ring it never crosses from one side of what sticks out to the other.
      const off = angleOf(at[0], at[1]) - way.avoid;
      if (Math.abs(off) > 0.25 || Math.abs(off) < 1e-6) continue;
      assert.ok(side === 0 || Math.sign(off) === side, `the walk to ${seatAt} goes past`);
      side = Math.sign(off);
    }
    near(at[0], seat[0]);
    near(at[2], seat[2]);
  }
});

test('a rider walks on, sits while it moves, and is at the exit when their turn there comes', () => {
  const show = rideShow({
    kind: 'x', speed: () => 1, parts: () => [], seat: (n, k) => [Math.sin(n + k) * 0.9, Math.cos(n + k) * 0.9, 0.5, 0], way: { spec, ring: 1.27, floor: 0.2 },
  });
  const round = { from: 0, to: 16 + GET_ON + 40 + GET_OFF, seats: Int16Array.from([0, 1, 2, 3, 4, 5, 6, 7]) };
  const { door, exit } = lotOf(spec);
  for (let n = 0; n < 8; n++) {
    const first = show.rider(n, round, 2 * n + 1).slice();
    near(first[0], door[0]);
    near(first[1], door[1]);
    assert.equal(first[4], 1);
    assert.equal(show.rider(n, round, movingOf(round)[0])[4], 0, `seat ${n} is sat on before it moves`);
    const last = show.rider(n, round, round.to + n).slice();
    near(last[0], exit[0], 1e-9);
    near(last[1], exit[1], 1e-9);
    assert.equal(show.rider(n, round, movingOf(round)[1])[4], 0, `seat ${n} is still sat on when it stops`);
  }
});

test('a ride may bring its own way to a seat, which the way out walks backwards', () => {
  const asked = [];
  const path = (side, seat, n) => {
    asked.push([side, n]);
    const gate = side === 'in' ? lotOf(spec).door : lotOf(spec).exit;
    return {
      length: 2,
      at: (u, out) => {
        for (let i = 0; i < 3; i++) out[i] = [gate[0], gate[1], 0][i] + (seat[i] - [gate[0], gate[1], 0][i]) * u;
        out[3] = 0.25;
        return out;
      },
    };
  };
  const show = rideShow({ kind: 'x', speed: () => 1, parts: () => [], seat: () => [0.5, 0.5, 0.3, 0], way: { spec, path } });
  const round = { from: 0, to: 16 + GET_ON + 40 + GET_OFF, seats: Int16Array.from([0, 1, 2, 3, 4, 5, 6, 7]) };
  near(show.rider(3, round, 7)[0], lotOf(spec).door[0]);
  const leaving = show.rider(3, round, round.to + 3).slice();
  near(leaving[0], lotOf(spec).exit[0]);
  near(leaving[3], 0.75);
  assert.deepEqual(asked, [['in', 3], ['out', 3]]);
});

test('a live part is not put as a picture, and a seat that leans tells how', () => {
  const list = partList(2);
  livePart(list[0], 'boat', 0.5, 0, 0.2, 0.25, 0.1);
  place(list[1], 'booth-friend', 'd0', 1, 1, 0, 0);
  assert.deepEqual([list[0].live, list[0].pitch, list[0].roll, list[0].frame, list[1].live], [true, 0.1, 0, 'e', false]);
  const show = rideShow({ kind: 'x', speed: () => 1, parts: () => list, seat: () => [0, 0, 1, 0, 0.05, 0.02], way: { spec, ring: 1.2, floor: 0.2 } });
  const put = [];
  show.extras(0, (id) => put.push(id), { x: 0, y: 0, how: 0, paint: 0, round: 0, calm: false, id: (model) => model }, 0);
  assert.deepEqual(put, ['booth-friend']);
  assert.deepEqual(show.carry(0, 0.5, 0).slice(4), [0, 0.05, 0.02]);
  const round = { from: 0, to: 80, seats: Int16Array.from([0, 1, 2, 3, 4, 5, 6, 7]) };
  assert.deepEqual(show.rider(0, round, 2).slice(4), [1, 0, 0]);
});

test('a ride that says which part carries a seat passes it on', () => {
  const own = { kind: 'x', speed: () => 1, parts: () => [], seat: () => [0, 0, 0, 0], way: { spec, ring: 1.2, floor: 0.2 } };
  assert.equal(rideShow({ ...own, on: (n) => n + 2 }).on(3), 5);
  assert.equal(rideShow(own).on, undefined);
});
