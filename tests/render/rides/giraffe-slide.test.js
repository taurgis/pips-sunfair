import { test } from 'node:test';
import assert from 'node:assert/strict';

import { giraffeSlide as show } from '../../../src/render/rides/giraffe-slide.js';
import { slidesAt } from '../../../src/render/rides/giraffe-slide-rider.js';
import { SLIDE, STAIRS, RISER, slideAt } from '../../../src/render/rides/giraffe-slide-way.js';
import { lotOf } from '../../../src/render/rides/form.js';
import spec from '../../../src/shared/catalog/rides/giraffe-slide.js';
import { frame } from '../../../art/models/rides/giraffe-slide-frame.js';
import { around, booth } from '../../../art/models/rides/form.js';
import { giraffeBody } from '../../../art/models/rides/giraffe-tower.js';
import { takeApart } from '../../../tools/bake/triangles.mjs';

/** A tick of the day at 60 pictures a second. */
const FRAME = 1 / 36;
/** Half the width of somebody, as the other rides count it. */
const BODY = 0.15;
const lot = lotOf(spec);
const roundOf = (riders) => {
  const seats = new Int16Array(spec.seats).fill(-1);
  for (let i = 0; i < riders; i++) seats[i] = i;
  return { from: 0, to: 2 * riders + spec.round, seats };
};
const who = (n, round, t, calm) => [...show.rider(n, round, t, 0, calm)];
const everyone = (count, round, t, calm) => Array.from({ length: count }, (_, n) => who(n, round, t, calm));
const partsAt = (round, t, calm, riders) => show.parts(show.time(round, t), 0, calm, t, riders).map((p) => ({ ...p }));
/** By how much two turns differ, the short way round. */
const turned = (a, b) => Math.abs(((a - b + 1.5) % 1) - 0.5);
const gate = ([x, y], p) => Math.hypot(p[0] - x, p[1] - y) < 1e-6;

test('everybody comes in at the door and is at the exit when their turn there comes', () => {
  for (const calm of [false, true]) {
    for (let riders = 1; riders <= spec.seats; riders++) {
      const round = roundOf(riders);
      for (let n = 0; n < riders; n++) {
        assert.ok(gate(lot.door, who(n, round, round.from + 2 * n + 1, calm)), `rider ${n} at the door`);
        assert.ok(gate(lot.exit, who(n, round, round.to + n, calm)), `rider ${n} of ${riders} at the exit`);
      }
    }
  }
});

test('one after the other: each lets go only when the one before is off the lower half', () => {
  for (let n = 1; n < spec.seats; n++) {
    const before = who(n - 1, roundOf(spec.seats), slidesAt(n), false);
    assert.ok(before[2] < (SLIDE.top + SLIDE.end) / 2, `rider ${n - 1} is still at ${before[2]}`);
  }
});

test('nobody jumps at 60 pictures a second, and on the slide the turn, slope and lean run smoothly', () => {
  for (const calm of [false, true]) {
    const round = roundOf(spec.seats);
    let before = everyone(spec.seats, round, 1, calm);
    for (let t = 1; t <= round.to + spec.seats; t += FRAME) {
      const now = everyone(spec.seats, round, t, calm);
      now.forEach((p, n) => {
        const q = before[n];
        const gone = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        assert.ok(gone < 0.0625, `rider ${n} jumps ${gone.toFixed(3)} at tick ${t.toFixed(2)}`);
        if (p[4] || q[4]) return;
        assert.ok(turned(p[3], q[3]) + turned(p[5], q[5]) + turned(p[6], q[6]) < 0.02, `rider ${n} flips at tick ${t.toFixed(2)}`);
      });
      before = now;
    }
  }
});

test('the head turns without a jump and without steps, and rests between rounds', () => {
  for (const calm of [false, true]) {
    for (const riders of [1, spec.seats]) {
      const round = roundOf(riders);
      let before = partsAt(round, 0, calm, riders)[0];
      assert.equal(before.turn, 0.25);
      for (let t = 0; t <= round.to; t += FRAME) {
        const now = partsAt(round, t, calm, riders)[0];
        assert.ok(turned(now.turn, before.turn) < 0.006, `the head jumps at tick ${t.toFixed(2)}`);
        // While somebody is on the slide she is never quite still.
        const watching = t > slidesAt(0) && t < slidesAt(riders - 1) + 4;
        if (watching) assert.ok(now.turn !== before.turn, `the head stands still at tick ${t.toFixed(2)}`);
        before = now;
      }
      assert.ok(turned(before.turn, 0.25) < 1e-9);
      assert.equal(show.parts(-1, 0, calm, 0, riders)[0].turn, 0.25);
    }
  }
});

test('there is a leaf under everybody who slides and under nobody else', () => {
  const round = roundOf(3);
  for (let t = 0; t <= round.to; t += 0.1) {
    const leaves = partsAt(round, t, false, 3).filter((p) => p.model === 'giraffe-slide-mat');
    const sitting = everyone(3, round, t, false).filter((p) => !p[4]);
    for (const leaf of leaves) assert.ok(sitting.some((p) => Math.hypot(p[0] - leaf.x, p[1] - leaf.y) < 0.02), `a leaf alone at ${t}`);
    for (const p of sitting) assert.ok(leaves.some((l) => Math.hypot(p[0] - l.x, p[1] - l.y) < 0.02), `no leaf at ${t}`);
  }
});

test('on foot nobody is nearer to another than a body, and on the slide nobody catches up', () => {
  for (const calm of [false, true]) {
    for (let riders = 2; riders <= spec.seats; riders++) {
      const round = roundOf(riders);
      for (let t = 0; t < round.to + riders; t += 0.05) {
        const here = everyone(riders, round, t, calm);
        here.forEach((p, a) => here.forEach((q, b) => {
          // Before the door and past the exit they are the day's to show.
          if (b <= a || Math.abs(p[2] - q[2]) > 0.5 || gate(lot.door, p) || gate(lot.door, q) || gate(lot.exit, p) || gate(lot.exit, q)) return;
          assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.32, `riders ${a} and ${b} of ${riders} meet at tick ${t.toFixed(2)}`);
        }));
      }
    }
  }
});

/** Points all over everything that stands, in cells of a quarter tile. */
function standing() {
  const cells = new Map();
  for (const object of [giraffeBody(), frame(), around(spec), booth(spec)]) {
    const { position: p, flags } = takeApart(object);
    for (let t = 0; t < flags.length; t++) {
      const v = [0, 1, 2].map((k) => Array.from(p.subarray(t * 9 + k * 3, t * 9 + k * 3 + 3)));
      const long = Math.max(...[[0, 1], [1, 2], [2, 0]].map(([a, b]) => Math.hypot(...v[a].map((c, j) => c - v[b][j]))));
      const n = Math.max(1, Math.ceil(long / 0.03));
      for (let a = 0; a <= n; a++) {
        for (let b = 0; b <= n - a; b++) {
          const q = [0, 1, 2].map((j) => v[0][j] + ((v[1][j] - v[0][j]) * a + (v[2][j] - v[0][j]) * b) / n);
          const key = `${Math.floor(q[0] * 4)},${Math.floor(q[2] * 4)}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(q);
        }
      }
    }
  }
  return cells;
}

test('on the way nobody goes through the giraffe, the stairs, a rail, the slide or the fence', () => {
  const cells = standing();
  const round = roundOf(spec.seats);
  for (let t = 0; t < round.to + spec.seats; t += 0.1) {
    everyone(spec.seats, round, t, false).forEach((p, n) => {
      const [x, y, height, , walking] = p;
      const stairs = x < -1 && y < STAIRS.foot && y > -0.8;
      // What they stand on reaches to their feet: a tread ahead, the floor and the low sides of the trough.
      const low = height + (stairs || !walking ? RISER + 0.04 : 0.16);
      for (let i = Math.floor((x - BODY) * 4); i <= Math.floor((x + BODY) * 4); i++) {
        for (let j = Math.floor((y - BODY) * 4); j <= Math.floor((y + BODY) * 4); j++) {
          for (const q of cells.get(`${i},${j}`) ?? []) {
            if (q[1] < low || q[1] > height + 0.55) continue;
            assert.ok(Math.hypot(q[0] - x, q[2] - y) > BODY - 0.03,
              `rider ${n} at ${x.toFixed(2)}, ${y.toFixed(2)}, ${height.toFixed(2)} is in something at tick ${t.toFixed(1)}`);
          }
        }
      }
    });
  }
});

test('whoever slides is on the floor of the slide', () => {
  const round = roundOf(1);
  const at = [0, 0, 0, 0];
  for (let t = slidesAt(0); t < slidesAt(0) + 4; t += 0.1) {
    const p = who(0, round, t, false);
    let best = Infinity;
    for (let d = -0.2; d < 3.5; d += 0.005) {
      slideAt(d, at);
      best = Math.min(best, Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]));
    }
    assert.ok(best < 0.03, `${best.toFixed(3)} off the slide at tick ${t.toFixed(1)}`);
  }
});
