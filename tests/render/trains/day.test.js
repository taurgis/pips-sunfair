/**
 * What is drawn against the plan, at a thousand moments of days with a train (docs/plan.md, TN2): whoever rides sits in
 * the basket of their seat where the train is drawn, and whoever walks or waits is clear of the train and of the arms
 * of its crossings, with the sizes that the pictures have.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { planDay } from '../../../src/core/day/index.js';
import { readTrain, trainAt } from '../../../src/core/train/index.js';
import { shutAt } from '../../../src/render/trains/air.js';
import { TRAIN } from '../../../src/render/trains/numbers.js';
import { crossingTimes, seatOf } from '../../../src/render/trains/parts.js';
import { gatesOf } from '../../../src/render/trains/track.js';
import { unitAt } from '../../../src/render/trains/way.js';
import { trainPark } from '../../../tools/train/parks.mjs';

/** Half of a body, as `npm run clip` takes it, in tiles; an arm is so thick on each side. */
const BODY = 0.15;
const ARM = 0.04;
const SEEDS = [4, 3, 8, 10, 16, 54];
const MOMENTS = 200;

/** How far [x, y] is from the box of a unit, whose middle is `unit` and which looks along (dx, dy). */
function fromBox(unit, long, half, x, y) {
  const ahead = (x - unit.x) * unit.dx + (y - unit.y) * unit.dy;
  const across = (x - unit.x) * unit.dy - (y - unit.y) * unit.dx;
  return Math.hypot(Math.max(0, Math.abs(ahead) - long), Math.max(0, Math.abs(across) - half));
}

/** How far [x, y] is from the piece that starts at `gate` and goes `long` along it. */
function fromArm(gate, x, y) {
  const ahead = (x - gate.x) * gate.dx + (y - gate.y) * gate.dy;
  const along = Math.max(0, Math.min(gate.long, ahead));
  return Math.hypot(x - gate.x - gate.dx * along, y - gate.y - gate.dy * along);
}

test('everybody who rides is in their basket, and nobody is in the drawn train or under a lowered arm', () => {
  const unit = { x: 0, y: 0, dx: 1, dy: 0, s: 0 };
  const where = /** @type {any} */ ({});
  const seat = [0, 0, 0, 0, 0];
  const at = /** @type {any} */ ({});
  let riders = 0;
  let near = 0;
  for (const seed of SEEDS) {
    const last = trainPark(seed).at(-1);
    const day = planDay(last.input).result();
    for (const train of last.input.trains ?? []) {
      const rails = readTrain(train, new Set(last.input.paths.map(([tile]) => tile)));
      const run = day.train(train.id);
      if (!run) continue;
      const times = crossingTimes(rails, run);
      const gates = gatesOf(rails);
      for (let i = 0; i < MOMENTS; i++) {
        const t = run.from + ((run.to - run.from) * (i + 0.37)) / MOMENTS;
        if (!trainAt(rails, run, t, at)) continue;
        for (let n = 0; n < day.count; n++) {
          if (!day.where(n, t, where) || where.doing === 'ride' || where.doing === 'platform') continue;
          if (where.doing === 'train') {
            if (where.ride !== train.id) continue;
            riders++;
            seatOf(rails, at.head, where.seat, seat);
            unitAt(rails.line, at.head, seat[4], unit);
            const off = fromBox(unit, TRAIN.basket.half, TRAIN.basket.side, seat[0], seat[1]);
            assert.equal(off, 0, `park ${seed}, tick ${t.toFixed(1)}: rider ${n} is beside basket ${seat[4]}`);
            continue;
          }
          for (let k = 0; k < 4; k++) {
            unitAt(rails.line, at.head, k, unit);
            const [long, half] = k
              ? [TRAIN.basket.half, TRAIN.basket.side]
              : [(TRAIN.engine.front + TRAIN.engine.back) / 2, TRAIN.engine.width / 2];
            const gap = fromBox(unit, long, half, where.x, where.y);
            if (gap < 1) near++;
            assert.ok(gap > BODY, `park ${seed}, tick ${t.toFixed(1)}: ${n} (${where.doing}) is ${gap.toFixed(2)} from unit ${k}`);
          }
          for (const gate of gates) {
            if (shutAt(times[gate.crossing], t) < 0.5) continue;
            const gap = fromArm(gate, where.x, where.y);
            assert.ok(gap > BODY + ARM, `park ${seed}, tick ${t.toFixed(1)}: ${n} (${where.doing}) is ${gap.toFixed(2)} from an arm`);
          }
        }
      }
    }
  }
  assert.ok(riders > 20, `somebody rode: ${riders}`);
  assert.ok(near > 20, `somebody came near: ${near}`);
});
