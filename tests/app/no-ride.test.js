/** A ride that cannot be made, such as when its code did not come over: Pip says so, and the park is the child's again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { createAlongRide } from '../../src/app/along.js';
import { createAhead } from '../../src/app/along-ahead.js';
import { coachLine } from '../../src/ui/play/coach.js';
import words from '../../src/ui/play/coach-words.js';

/** A desk whose painter has nothing to draw a ride with, so that making one ready fails. */
function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const browser = installBrowser();
  const said = [];
  const fingers = [];
  const slowed = [];
  const desk = {
    ui: { root: { hidden: false, parentElement: browser.document.body } },
    sun: { run() {}, slow: () => slowed.push(true) },
    fingers: { setEnabled: (on) => fingers.push(on) },
    view: {},
    audio: { along() {}, sfx() {} },
    camera: { value: { x: 30, y: 40, zoom: 2 } },
    painter: {},
    park: { state: { rides: [{ id: 3, kind: 'carousel', x: 1, y: 1, opens: 0 }], trains: [] } },
    plan: { rounds: () => [] },
    t: 10,
    hush() {},
    say: (event) => said.push(event),
  };
  return { browser, desk, said, fingers, slowed };
}

test('Pip says that riding along is not working just now, and the park is back', async (t) => {
  const { browser, desk, said, fingers, slowed } = setup(t);
  const ride = createAlongRide(/** @type {any} */ (desk));
  await ride.start({ kind: 'seated', id: 3, x: 2, y: 2 });
  assert.deepEqual(said, ['noride']);
  assert.equal(ride.riding, false);
  assert.equal(desk.ui.root.hidden, false);
  assert.equal(fingers.at(-1), true);
  // After riding along the day goes by itself.
  assert.equal(slowed.length, 1);
  assert.equal(browser.document.body.querySelector('.along'), null);
  // The fault is still reported.
  assert.throws(() => t.mock.timers.runAll());
});

test('what Pip says then is a line of his own, in Dutch and English', () => {
  assert.deepEqual(coachLine('noride'), { key: 'coach.noride' });
  assert.ok(words.nl.noride);
  assert.ok(words.en.noride);
});

test('a ride that could not be made ready is not tried again for the same day', async (t) => {
  const { desk } = setup(t);
  const warn = t.mock.method(console, 'warn', () => {});
  const ahead = createAhead(/** @type {any} */ (desk));
  const settle = () => new Promise((done) => { setImmediate(done); });
  /** Loading the code of the ride takes as long as the machine needs: waited for, up to a generous end. */
  const tried = async (times) => {
    ahead.soon();
    const end = Date.now() + 30_000;
    while (warn.mock.callCount() < times && Date.now() < end) await settle();
    assert.equal(warn.mock.callCount(), times);
  };
  await tried(1);
  // The same day again: nothing is begun, so there is nothing to wait for.
  await tried(1);
  desk.plan = { rounds: () => [] };
  await tried(2);
});
