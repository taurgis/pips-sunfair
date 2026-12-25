import test from 'node:test';
import assert from 'node:assert/strict';
import { createSitting } from '../../src/app/guest-photo.js';

/**
 * A desk where one visitor is, at tick t, at `spot(t)` and does `doing(t)`; a ride of theirs lasts from 100 to 140.
 * A frame is a twentieth of a second, and a tick takes 0.6 seconds (shared/clock.js).
 */
function park(spot, doing) {
  const desk = /** @type {any} */ ({
    t: 100,
    sun: { dragging: false },
    view: { spotOf: () => spot(desk.t) },
    plan: {
      where: (n, t, out) => Object.assign(out, { doing: doing(t) }),
      visitor: () => ({ legs: [{ kind: 'ride', from: 100, to: 140 }] }),
    },
  });
  const shots = [];
  const sitting = createSitting(desk, (n) => shots.push({ n, t: desk.t }));
  const run = (seconds) => {
    for (let i = 0; i < seconds * 20; i++) {
      sitting.step(0.05);
      desk.t += 1 / 12;
    }
  };
  return { desk, sitting, shots, run };
}

/* Round and round in the middle of a ride: nearest to the viewer once in every `ROUND` ticks. */
const ROUND = 9;
const round = (t) => [30 + Math.cos((2 * Math.PI * t) / ROUND), 40 + Math.sin((2 * Math.PI * t) / ROUND), 0.5];

test('who sits is taken once the view has come to them, and only once', () => {
  const { sitting, shots, run } = park(() => [30, 40, 0.2], () => 'sit');
  sitting.wait(3);
  run(1);
  assert.equal(shots.length, 0);
  run(4);
  assert.deepEqual(shots.map((shot) => shot.n), [3]);
});

test('who rides is taken when they come past the front', () => {
  const { sitting, shots, run } = park(round, () => 'ride');
  sitting.wait(1);
  run(25);
  assert.equal(shots.length, 1);
  const [x, y] = round(shots[0].t);
  assert.ok(x + y > 30 + 40 + Math.SQRT2 - 0.15, `taken at tick ${shots[0].t}, at ${x}, ${y}`);
});

test('the photo does not wait for a ride that ends, and none is taken of a park that was left', () => {
  const late = park(round, () => 'ride');
  late.desk.t = 137;
  late.sitting.wait(1);
  late.run(5);
  assert.equal(late.shots.length, 1);
  assert.ok(late.shots[0].t < 140);

  const left = park(round, () => 'ride');
  left.sitting.wait(1);
  left.desk.plan = null;
  left.run(25);
  assert.equal(left.shots.length, 0);
});
