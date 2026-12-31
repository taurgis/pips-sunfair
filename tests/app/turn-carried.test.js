/** Turning what is carried with the keyboard, on the spot where it stood: the turn is what the child asked for. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fourSides, openSite } from './fake-site.js';
import { createPark, newState } from '../../src/core/park/index.js';

test('the key R turns a carried square ride, also when it is put back where it stood', () => fourSides(['chair-swing'], () => {
  const site = openSite();
  // The empty free island has every ride. The chair swing is square: turned it covers the same tiles.
  site.park = createPark(newState('free'));
  site.building.tab('rides');
  site.building.item('chair-swing');
  site.glass.key('ArrowRight');
  site.walk();
  site.glass.key('Enter');
  site.building.close();
  const chairs = () => site.rides.find((ride) => ride.kind === 'chair-swing');
  const swing = chairs();
  const face = swing.face ?? 0;
  // In the middle of the view, to tap it.
  Object.assign(site.desk.camera.value, { x: swing.x + 2.5, y: swing.y + 2.5 });
  if (!site.marks.shown.tools) site.tap(...site.middle(swing));
  site.button('move');
  // The marker of the keyboard starts in the middle of the view: there the ride stands.
  site.glass.key('ArrowRight');
  assert.deepEqual([site.ghost.x, site.ghost.y], [swing.x, swing.y]);
  site.glass.key('r');
  site.glass.key('Enter');
  const now = chairs();
  assert.deepEqual([now.x, now.y], [swing.x, swing.y], 'on the same spot');
  assert.equal(now.face ?? 0, (face + 1) % 4, 'and turned');
}));
