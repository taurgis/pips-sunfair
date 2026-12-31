/** Pip's story and the child's view (docs/onboarding.md section 2): it waits, and comes afterwards. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuiet } from '../../src/app/coach-quiet.js';
import { createStory } from '../../src/app/coach-story.js';
import { planDay } from '../../src/core/day/index.js';
import { createPark } from '../../src/core/park/index.js';
import { TICKS_PER_SECOND } from '../../src/shared/clock.js';

/** Day one with its three rides, the story of it, a view, and the real rule of quiet. */
function dayOne() {
  globalThis.window = /** @type {any} */ ({ innerWidth: 375, innerHeight: 667 });
  globalThis.document = /** @type {any} */ ({ documentElement: { classList: { contains: () => false } } });
  const park = createPark();
  for (const [kind, x, y] of /** @type {const} */ ([['carousel', 24, 46], ['teacups', 38, 46], ['caterpillar-train', 24, 54]])) {
    assert.ok(park.ask({ do: 'ride', kind, x, y }, 0).ok, kind);
  }
  const maker = planDay(park.dayInput());
  while (!maker.step());
  const camera = { value: { x: 32, y: 50, zoom: 0.7 }, show(x, y) { Object.assign(this.value, { x, y }); }, pan() {} };
  const desk = {
    park, camera, plan: maker.result(), t: 0, sun: { dragging: false, turn(t) { desk.t = t; }, slow() {} },
    building: { holds: false, chosen: null, tidy() {} },
    view: { ghost() {} }, painter: { toScreen: (x, y) => [x, y] },
  };
  const quiet = createQuiet(/** @type {any} */ (desk));
  const silent = { show() {}, hide() {}, put() {} };
  const story = createStory(/** @type {any} */ (desk), /** @type {any} */ ({
    learnt: () => false, mark() {}, tell() {}, speak() {}, hand: silent, glad: silent, ring: silent, walking: () => false, free: quiet.free,
  }));
  const seen = () => JSON.stringify(camera.value);
  /** So many seconds of frames, with the sun standing unless it runs. */
  const play = (seconds, running = false, done = () => false) => {
    for (let i = 0; i < seconds * 10 && !done(); i++) {
      if (running) desk.t += TICKS_PER_SECOND / 10;
      quiet.step(0.1);
      story.step(0.1);
    }
  };
  return { desk, quiet, story, seen, play };
}

test('the view goes to the hungry one only when the child leaves it alone', () => {
  const { desk, quiet, story, seen, play } = dayOne();
  const before = seen();
  const hand = /** @type {any} */ ({ holds: true });
  Object.assign(desk.building, hand);
  play(400, true, () => story.first.shown);
  assert.ok(story.first.shown, 'the balloon hangs');
  play(20);
  assert.equal(seen(), before, 'something is in the hand');

  desk.building.holds = false;
  desk.sun.dragging = true;
  play(5);
  assert.equal(seen(), before, 'the sun is dragged');

  desk.sun.dragging = false;
  quiet.down({ pointerId: 1, isPrimary: true });
  play(10);
  assert.equal(seen(), before, 'a finger draws');
  quiet.up({ pointerId: 1 });
  story.touched();
  play(2);
  assert.equal(seen(), before, 'a finger was just here');
  play(2);
  assert.notEqual(seen(), before, 'then it comes');
});

test('a tap on the balloon asks for the view: it goes at once, and waits again after the next touch', () => {
  const { quiet, story, seen, play } = dayOne();
  quiet.down({ pointerId: 1, isPrimary: true });
  play(400, true, () => story.first.shown);
  quiet.up({ pointerId: 1 });
  const before = seen();
  story.touched();
  assert.equal(story.tap(/** @type {any} */ (story.first.balloon())), true);
  play(0.3);
  assert.notEqual(seen(), before);

  quiet.down({ pointerId: 2, isPrimary: true });
  story.touched();
  const held = seen();
  play(2);
  assert.equal(seen(), held, 'the finger holds it still');
});
