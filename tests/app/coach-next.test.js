/** The rides still on the cart on day one: when Pip offers one, and when he leaves the child be. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createNext } from '../../src/app/coach-next.js';
import { AFTERNOON } from '../../src/shared/first-days.js';

/** A park with a carousel and the ice cream, and two rides on the cart. */
function open({ rides = ['carousel'], fed = true, t = 300 } = {}) {
  const state = {
    cart: 3 - rides.length, known: ['carousel', 'teacups', 'caterpillar-train'],
    rides: rides.map((kind, id) => ({ id, kind })), things: fed ? [{ id: 9, kind: 'icecream' }] : [],
  };
  const desk = /** @type {any} */ ({ park: { state }, t, building: { chosen: null, holds: false } });
  const learnt = new Set();
  const know = { tab: null, idle: 100, busy: false, walking: false };
  const next = createNext(desk, {
    learnt: (name) => learnt.has(name), mark: (name) => learnt.add(name), tab: () => know.tab, idle: () => know.idle,
    busy: () => know.busy, walking: () => know.walking,
    gestures: /** @type {any} */ ({ freeSpot: () => () => [1, 2] }),
  });
  /** Seconds go by, and what Pip has to show then. */
  const wait = (seconds) => {
    for (let i = 0; i <= seconds; i++) next.step(1);
    return next.now(1);
  };
  const build = (kind) => {
    state.rides.push({ id: state.rides.length, kind });
    state.cart--;
  };
  return { desk, state, learnt, know, next, wait, build };
}

test('after the ice cream and a quiet while he offers the next ride, at Build, and once', () => {
  const site = open();
  assert.equal(site.wait(20), null, 'not at once');
  const offer = site.wait(15);
  assert.deepEqual([offer.say, offer.hand], ['another', { key: 'item-teacups' }]);
  // The hand has shown it: the game marks it, and it does not come again that morning.
  site.learnt.add('another');
  assert.equal(site.wait(1), null);
  assert.equal(site.wait(200), null);
});

test('in the afternoon once more while a ride is left, with other words', () => {
  const site = open();
  site.wait(40);
  site.build('teacups');
  assert.equal(site.wait(1), null, 'it was taken up');
  assert.ok(site.learnt.has('another'));
  assert.equal(site.wait(200), null, 'the morning has had its offer');
  site.desk.t = AFTERNOON + 1;
  const offer = site.wait(40);
  assert.deepEqual([offer.say, offer.hand], ['onemore', { key: 'item-caterpillar-train' }]);
  site.build('caterpillar-train');
  assert.equal(site.wait(100), null);
});

test('a ride in the hand is shown where it may stand', () => {
  const site = open();
  site.wait(40);
  site.desk.building.chosen = 'teacups';
  assert.equal(site.next.now(1).phase, 'place');
});

test('a child that builds by itself never hears it, nor one before the ice cream, nor on a later day', () => {
  for (const [name, how] of /** @type {[string, Parameters<typeof open>[0]][]} */ ([
    ['two rides of its own', { rides: ['carousel', 'teacups'] }], ['no ice cream yet', { fed: false }], ['the cart is empty', {
      rides: ['carousel', 'teacups', 'caterpillar-train'] }],
  ])) {
    const site = open(how);
    assert.equal(site.wait(100), null, name);
    site.desk.t = AFTERNOON + 1;
    assert.equal(site.wait(100), null, `${name}, in the afternoon`);
  }
  const site = open();
  site.next.step(100);
  assert.equal(site.next.now(2), null);
  // Who keeps building, or keeps touching, is left to it.
  for (let i = 0; i < 10; i++) {
    site.state.things.push({ id: 20 + i, kind: 'tulip' });
    assert.equal(site.wait(10), null);
  }
  site.know.idle = 1;
  assert.equal(site.wait(100), null);
});

test('while somebody is followed he lets the child watch, and later shows the cross first: the tray is behind the card', () => {
  const site = open();
  Object.assign(site.know, { walking: true, idle: 10 });
  assert.equal(site.wait(60), null, 'the child is watching');
  site.know.idle = 25;
  const offer = site.wait(1);
  assert.deepEqual([offer.say, offer.phase, offer.hand], ['another', 'close', { key: 'follow' }]);
  site.know.walking = false;
  assert.deepEqual(site.wait(1).hand, { key: 'item-teacups' });
});
