/** The button on a ride to ride along in it: there until the child has ridden once, then above the train that is open. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { createRideHere } from '../../src/app/ride-here.js';

function setup() {
  const browser = installBrowser();
  Object.assign(browser.window, { innerWidth: 375, innerHeight: 667 });
  const said = [];
  const own = { quiet: false, ridden: false };
  const desk = {
    ui: { root: globalThis.document.body },
    building: { train: null },
    camera: { value: { x: 0, y: 0 } },
    painter: { toScreen: () => [100, 200] },
    park: { state: { rides: [{ id: 3, kind: 'coaster', track: [], x: 1, y: 1, opens: 0 }], trains: [] } },
    plan: { rounds: () => [] },
    t: 10,
    ride: (one) => said.push(one.kind),
  };
  const here = createRideHere(/** @type {any} */ (desk), { quiet: () => own.quiet, ridden: () => own.ridden });
  const button = () => browser.find('along');
  return { desk, own, here, button, said };
}

test('it stands over the coaster, rides it on a tap, and goes when something else lies on the park', () => {
  const { own, here, button, said } = setup();
  here.draw();
  assert.ok(!button().hidden);
  button().click();
  assert.deepEqual(said, ['coaster']);
  own.quiet = true;
  here.draw();
  assert.ok(button().hidden);
});

test('once the child has ridden it is gone, and it has nothing to offer for a train that is not there', () => {
  const { desk, own, here, button } = setup();
  own.ridden = true;
  here.draw();
  assert.ok(button().hidden);
  desk.building.train = 9;
  here.draw();
  assert.ok(button().hidden);
});

test('it stays under a finger until the tap is through, although the touch already counts as ridden', () => {
  const { own, here, button, said } = setup();
  here.draw();
  button().dispatch('pointerdown');
  own.ridden = true;
  here.draw();
  assert.ok(!button().hidden);
  button().dispatch('pointerup');
  button().click();
  assert.deepEqual(said, ['coaster']);
  here.draw();
  assert.ok(button().hidden);
});
