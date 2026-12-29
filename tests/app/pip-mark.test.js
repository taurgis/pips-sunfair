/** The sign over Pip: only when the park is far away, and never when the screen has something else to say. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPipMark } from '../../src/app/pip-mark.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function setUp() {
  const { document, window } = installBrowser();
  Object.assign(window, { innerWidth: 375, innerHeight: 667 });
  const root = document.createElement('div');
  document.body.append(root);
  let spot = [180, 300];
  const desk = {
    ui: { root }, t: 100, camera: { value: { x: 30, y: 50, zoom: 0.2 } }, painter: { toScreen: () => spot },
    plan: { pip: (_t, out) => Object.assign(out, { x: 30, y: 50 }) },
  };
  const mark = createPipMark(/** @type {any} */ (desk));
  const sign = () => root.querySelector('.pip-mark');
  // The first frame far away only puts the sign there.
  mark.step(false);
  return { desk, mark, on: () => sign().classList.contains('pip-mark--on'), sign, move: (to) => { spot = to; } };
}

test('far away a sign with his face stands on him, near by it goes', () => {
  const { desk, mark, on, sign, move } = setUp();
  mark.step(false);
  assert.equal(on(), true);
  assert.match(sign().style.transform, /translate\(180px, 300px\)/);
  assert.equal(sign().children.length, 1);
  move([200.4, 310]);
  mark.step(false);
  assert.match(sign().style.transform, /translate\(200px, 310px\)/);
  for (const zoom of [0.5, 0.8, 1.6]) {
    desk.camera.value.zoom = zoom;
    mark.step(false);
    assert.equal(on(), false, `zoom ${zoom}`);
  }
});

test('it stays away while the child is busy, when he is off the screen and before there is a day', () => {
  const { desk, mark, on, move } = setUp();
  mark.step(true);
  assert.equal(on(), false);
  move([-20, 300]);
  mark.step(false);
  assert.equal(on(), false);
  move([180, 300]);
  desk.plan = null;
  mark.step(false);
  assert.equal(on(), false);
});
