/** What is chosen in the park: a turn with no room, Undo, the folding row and the sun that hastens. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fourSides, openSite } from './fake-site.js';
import { packPark } from '../../src/core/park/index.js';

test('a turn with no room shakes and changes nothing, and Take away lights Undo until the next thing', () => fourSides(['carousel'], () => {
  const site = openSite();
  const lit = [];
  site.desk.ui.undoLit = (on) => lit.push(on);
  const carousel = site.put('rides', 'carousel', 24, 46);
  if (!site.marks.shown.tools) site.tap(...site.middle(carousel));
  const can = site.park.can;
  const ask = site.park.ask;
  site.park.can = () => ({ ok: false, why: 'occupied' });
  site.park.ask = site.park.can;
  const before = packPark(site.park.state);
  site.button('turn');
  assert.equal(packPark(site.park.state), before);
  assert.ok(site.marks.shown.swayed && site.marks.shown.tools, 'it shakes and stays chosen');
  Object.assign(site.park, { can, ask });
  site.button('remove');
  assert.equal(lit.at(-1), true);
  site.building.undo();
  assert.equal(lit.at(-1), false);
}));

test('once something is chosen the row of the strip folds away, and a tap on its tab brings it back', () => {
  const site = openSite();
  let last = [];
  site.desk.ui.strip = (...args) => { last = args; };
  const folded = () => last[3];
  site.building.tab('rides');
  assert.equal(folded(), false);
  site.building.item('carousel');
  assert.equal(folded(), false, 'the cards stay while it is in the hand');
  site.tap(...site.screen(26.5, 48));
  assert.equal(folded(), false, 'after putting one down the row stays: the next one often follows');
  site.tap(...site.screen(38, 50));
  assert.equal(folded(), true, 'a tap elsewhere in the park');
  site.building.tab('rides');
  assert.equal(folded(), false);
  site.tap(...site.middle(site.rides[0]));
  assert.equal(folded(), true, 'it was chosen in the park');
  site.button('move');
  assert.equal(folded(), true, 'and is carried over an open park');
  site.tap(...site.screen(38, 50));
  site.tap(...site.middle(site.rides[0]));
  site.building.tab(null);
  assert.ok(site.marks.shown.tools, 'closing the row leaves what is chosen in the park');
});

test('when something is taken away or carried off, the sun hastens to when the last one is out', async () => {
  const site = openSite();
  const to = [];
  site.sun.hasten = (t) => to.push(t);
  const carousel = site.put('rides', 'carousel', 24, 46);
  site.desk.plan = /** @type {any} */ ({ stands: (id) => [0, id === carousel.id ? 90 : 0] });
  if (!site.marks.shown.tools) site.tap(...site.middle(carousel));
  site.button('remove');
  await new Promise((done) => setImmediate(done));
  assert.deepEqual(to, [90]);
});
