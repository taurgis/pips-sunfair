/** The view goes a quarter at a time, glides to a side when the fingers let go, and fades there in calm motion. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera } from '../../src/app/camera.js';
import { createLookRound } from '../../src/app/look-round.js';
import { createView } from '../../src/render/gl/view.js';

/** A real view of the painter and a real camera, and what the button and the fade were told. */
function setup({ calm = false } = {}) {
  const view = createView();
  const painter = { look: (quarters) => view.turn(quarters), seen: view.seen, back: view.back };
  const camera = createCamera(null, painter);
  camera.home(1024, 768);
  const said = [];
  let faded = 0;
  const round = createLookRound(painter, camera, {
    calm: () => calm, fade: () => faded++, onSide: (side, quarters) => said.push([side, quarters]),
  });
  const wait = (seconds) => {
    for (let s = 0; s < seconds; s += 1 / 60) round.step(1 / 60);
  };
  return { view, camera, round, said, wait, faded: () => faded };
}

const QUARTER = Math.PI / 2;

test('a tap on the button glides a quarter in less than a second, four taps are home', () => {
  const { view, round, said, wait } = setup();
  round.by(1);
  wait(0.3);
  assert.ok(view.turned.quarters > 0 && view.turned.quarters < 1, `${view.turned.quarters}`);
  wait(0.7);
  assert.equal(view.turned.quarters, 1);
  assert.deepEqual(said.at(-1), [1, 1]);
  for (let i = 0; i < 3; i++) {
    round.by(1);
    wait(1);
  }
  assert.equal(view.turned.quarters, 0);
  assert.deepEqual(said.at(-1), [0, 4], 'the needle goes on, not back');
});

test('the fingers take the view along; let go, it goes on from 0.28 of a quarter, else back', () => {
  for (const [much, side] of [[0.2, 0], [0.35, 1], [1.2, 1], [1.4, 2], [-0.35, 3], [-0.2, 0]]) {
    const { view, round, wait } = setup();
    for (let i = 0; i < 10; i++) round.twist((much * QUARTER) / 10, 0, 0);
    assert.ok(Math.abs(view.turned.quarters - (((much % 4) + 4) % 4)) < 1e-9, `${much}: under the fingers`);
    round.twist(null, 0, 0);
    wait(2);
    assert.equal(view.turned.quarters, side, `${much}`);
    assert.equal(round.side, side, `${much}`);
  }
});

test('the point under the fingers stays where it is', () => {
  const { view, camera, round } = setup();
  /** What lies 200 pixels right of the middle. */
  const under = () => {
    const [u, v] = view.seen(camera.value.x, camera.value.y);
    const aside = 200 / camera.value.zoom / 64;
    return view.back(u + aside, v - aside);
  };
  const before = under();
  round.twist(0.6, 200, 0);
  const after = under();
  assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) < 1e-6, `${before} ${after}`);
});

test('in calm motion nothing turns under the fingers, and the other side fades in', () => {
  const { view, round, faded } = setup({ calm: true });
  round.twist(0.6 * QUARTER, 0, 0);
  assert.equal(view.turned.quarters, 0);
  round.twist(null, 0, 0);
  assert.equal(view.turned.quarters, 1);
  assert.equal(faded(), 1);
  round.key('back-round');
  assert.equal(view.turned.quarters, 0);
  assert.equal(faded(), 2);
});

test('the keys turn, others are not theirs, and a park opens from the gate again', () => {
  const { view, round, wait, said } = setup();
  assert.equal(round.key('turn'), false);
  assert.equal(round.key('round'), true);
  wait(1);
  assert.equal(view.turned.quarters, 1);
  round.reset();
  assert.equal(view.turned.quarters, 0);
  assert.deepEqual(said.at(-1), [0, 0]);
});
