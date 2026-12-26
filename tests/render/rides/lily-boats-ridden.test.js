/**
 * Riding along in a lily boat (docs/rides/lily-boats.md): the two in front turn to each other, one at a time and without
 * touching, so that one sees who they are, and the eye of who rides along stays under the deck of a bridge.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCarried } from '../../../src/render/along/carried.js';
import { GAZES } from '../../../src/render/along/gazes.js';
import lily from '../../../src/render/rides/lily-boats.js';
import { movingOf } from '../../../src/render/rides/form.js';
import spec from '../../../src/shared/catalog/rides/lily-boats.js';
import { N } from '../../../src/shared/iso.js';
import { ARCH } from '../../../src/shared/water.js';
import { partOnly } from '../../helpers/part.mjs';
import { VISITORS, hull, middleOf, seatAt, seated, sitter, moved, spun, waters } from './lily-bodies.js';
import { cut, solid } from './sunflower-wheel-shapes.js';

const PART = partOnly(import.meta.url);
/** The deck of a bridge is so thick, under the height that it lifts who walks on it (render/land/bridges.js). */
const THICK = 0.09;
/** A full round, as long as one of a way of 54 tiles. */
const round = { from: 0, to: 150, seats: Int16Array.from({ length: spec.seats }, (_, i) => i) };
const [start, end] = movingOf(round);

/** A round so long that a turn takes many ticks: every pose of it can be looked at. */
const slow = { ...round, to: 1200 };
/** How far seat `n` is turned from the way of its boat at tick t, as a share of a turn. */
function turned(n, t, of = round) {
  const straight = lily.rider(n, of, t, 0, false)[3];
  return lily.ridden.rider(n, of, t, 0, false)[3] - straight;
}

test('riding along, the two in front turn to each other, one at a time and without a jolt', () => {
  for (const near of [0, 4]) {
    const most = [0, 0];
    let last = [0, 0];
    for (let t = round.from; t <= round.to; t++) {
      const now = [turned(near, t), turned(near + 1, t)];
      assert.ok(now[0] === 0 || now[1] === 0, `both at once at ${t}`);
      for (const i of [0, 1]) {
        assert.ok(Math.abs(now[i] - last[i]) < 0.1, `a jolt at ${t}`);
        if (t <= start || t >= end) assert.equal(now[i], 0, `turned at the quay at ${t}`);
        if (Math.abs(now[i]) > Math.abs(most[i])) most[i] = now[i];
      }
      last = now;
    }
    for (const i of [0, 1]) {
      assert.ok(Math.abs(most[i]) > 0.15, `seat ${near + i} turns only ${most[i]}`);
      // Towards the other: the way they look then has something of the way to them.
      assert.ok((seatAt(near + 1 - i)[0] - seatAt(near + i)[0]) * Math.sin(most[i] * Math.PI * 2) > 0, `seat ${near + i} turns away`);
    }
    for (let n = near + 2; n < near + 4; n++) assert.equal(turned(n, (start + end) / 2), 0, 'who sits behind looks ahead');
  }
});

/** A visitor on seat `n` as they sit at tick t while somebody rides along, in the measures of their boat. */
function glancer(n, animal, t) {
  const [x, y, h, turn] = lily.rider(n, slow, t, 0, false);
  const [x2, y2, h2, turn2] = lily.ridden.rider(n, slow, t, 0, false);
  const [sin, cos] = [Math.sin(turn * Math.PI * 2), Math.cos(turn * Math.PI * 2)];
  const seat = seatAt(n);
  const at = [seat[0] + (x2 - x) * cos - (y2 - y) * sin, seat[1] + h2 - h, seat[2] + (x2 - x) * sin + (y2 - y) * cos];
  return moved(spun(sitter(animal), turn2 - turn), at);
}

test('while they turn, the two in front touch neither each other, who sits behind, nor the boat', () => {
  const rim = solid(hull.filter((t) => [1, 4, 7].some((i) => t[i] > 0.16)));
  const high = (list) => list.filter((t) => [1, 4, 7].every((i) => t[i] > 0.16));
  const others = [0, 1, 2, 3].map((n) => VISITORS.map((other) => solid(seated(n, other))));
  for (const n of [0, 1]) {
    // Every turn of one glance, from none to all the way and back.
    const poses = new Map();
    const [from, to] = movingOf(slow);
    for (let t = from; t <= to; t++) {
      const turn = turned(n, t, slow);
      if (turn) poses.set(turn.toFixed(2), t);
    }
    assert.ok(poses.size > 20, `seat ${n} turns in ${poses.size} poses`);
    for (const t of poses.values()) {
      for (const animal of PART ? VISITORS.slice(0, 4) : VISITORS) {
        const who = high(glancer(n, animal, t));
        assert.equal(cut(who, rim), null, `${animal} on seat ${n} in the boat at ${t}`);
        for (const m of [1 - n, 2, 3]) {
          VISITORS.forEach((other, i) => assert.equal(cut(who, others[m][i]), null, `${animal} on ${n} and ${other} on ${m} at ${t}`));
        }
      }
    }
  }
});

test('the eye of who rides along stays under the deck of a bridge, from every seat', () => {
  let passed = 0;
  for (const { ride } of waters(PART ? 3 : 12)) {
    const { way } = ride.boats;
    // A bridge over one tile of the way at a time, away from the quay.
    for (const tile of [way[Math.floor(way.length / 2)], way[way.length - 3]]) {
      const lift = (x, y) => (Math.floor(y) * N + Math.floor(x) === tile ? ARCH : 0);
      const show = lily.of(ride, lift).ridden;
      const middle = /** @type {[number, number]} */ (middleOf(ride));
      for (const seat of [0, 2, 5, 7]) {
        const along = createCarried({ show, middle, face: ride.face, round, nth: 0, seat, calm: false, gaze: GAZES['lily-boats'] });
        const look = /** @type {any} */ ({});
        for (let sec = 0; sec <= along.seconds; sec += 0.05) {
          const { x, y, h } = along.eye(sec, look);
          if (!lift(x, y)) continue;
          passed++;
          assert.ok(h < ARCH - THICK - 0.02, `seat ${seat}: the eye at ${h.toFixed(2)} meets the deck on ${x.toFixed(1)}, ${y.toFixed(1)}`);
        }
      }
    }
  }
  assert.ok(passed > 100, `under a bridge at only ${passed} looks`);
});
