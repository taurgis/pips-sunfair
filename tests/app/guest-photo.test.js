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
  /* Looked at, a rider shows more of their head the nearer they are to the viewer, and looks our way there. */
  desk.view.pose = () => {
    const [x, y] = spot(desk.t);
    const near = x + y - 70;
    const at = desk.t;
    return { facing: near / Math.SQRT2, clear: 100 + 100 * near, eyes: 60, file: () => /** @type {any} */ (at) };
  };
  const shots = [];
  const sitting = createSitting(desk, (n, made) => shots.push({ n, t: desk.t, made }), () => [240, 320]);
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

test('of who rides the best of the moments is kept, and only one photo is taken', () => {
  const { sitting, shots, run } = park(round, () => 'ride');
  sitting.wait(1);
  run(36);
  assert.equal(shots.length, 1);
  const [x, y] = round(/** @type {number} */ (/** @type {unknown} */ (shots[0].made)));
  assert.ok(x + y > 30 + 40 + Math.SQRT2 - 0.15, `the picture is of tick ${shots[0].made}, at ${x}, ${y}`);
});

test('the photo does not wait for a ride that ends, and none is taken of a park that was left', () => {
  const early = park(round, () => 'ride');
  early.sitting.wait(1, 130);
  early.run(2);
  assert.equal(early.shots.length, 0, 'not worth it before the tick that was asked for');

  const late = park(round, () => 'ride');
  late.desk.t = 137;
  late.sitting.wait(1);
  late.run(5);
  assert.equal(late.shots.length, 1);
  assert.ok(late.shots[0].t < 140);

  const left = park(round, () => 'ride');
  left.sitting.wait(1);
  left.desk.plan = null;
  left.run(36);
  assert.equal(left.shots.length, 0);
});
