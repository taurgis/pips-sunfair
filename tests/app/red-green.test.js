/** What does not fit stays where the finger is and shows red there; nothing jumps to another place. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { openSite } from './fake-site.js';

test('a new ride that does not fit stays red where it is, and a finger that lands on it takes it on', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  site.building.tab('rides');
  site.building.item('carousel');
  const [sx, sy] = site.middle(carousel);
  site.tap(sx, sy);
  assert.equal(site.ghost.fits, false);
  const red = [site.ghost.x, site.ghost.y];
  assert.ok(site.marks.shown.lot.blocked().length > 0, 'the tiles that are in the way are marked');
  assert.equal(site.rides.length, 1);

  // A finger elsewhere pushes the park, and the red one stays where it was.
  site.glass.wait(500);
  site.glass.finger(1).down(20, 100).move(80, 100).move(140, 100).up();
  assert.deepEqual([site.ghost.x, site.ghost.y, site.ghost.fits], [...red, false]);

  // A finger on it takes it on, and where it shows green it is put down.
  site.glass.wait(500);
  const green = site.green('carousel', 38, 50);
  site.glass.finger(1).down(...site.screen(red[0] + 1.5, red[1] + 2)).move(...site.screen(34, 49)).move(...green).up();
  assert.equal(site.rides.length, 2);
});

test('what is carried and let go on red goes back to where it stood, still in the hand', () => {
  const site = openSite();
  const first = site.put('rides', 'carousel', 24, 46);
  const [x, y] = site.desk.painter.toTile(...site.green('teacups', 38, 50));
  const second = site.put('rides', 'teacups', x, y);
  site.tap(...site.screen(38, 40));
  site.tap(...site.middle(second));
  site.button('move');
  site.glass.wait(500);
  site.glass.finger(1).down(...site.middle(second)).move(...site.screen(30, 46)).move(...site.middle(first)).up();
  assert.deepEqual([site.park.state.rides[1].x, site.park.state.rides[1].y], [second.x, second.y]);
  assert.equal(site.building.chosen, 'teacups');
  assert.deepEqual([site.ghost.x, site.ghost.y, site.ghost.fits], [second.x, second.y, true]);
});

test('Pip says why as soon as the finger is on red, without waiting for it to let go, and stops where it is green', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  site.building.tab('rides');
  site.building.item('carousel');
  site.glass.wait(500);
  const finger = site.glass.finger(1).down(...site.middle(carousel));
  assert.equal(site.warned.at(-1), 'no-room');
  assert.equal(site.rides.length, 1);
  finger.move(...site.green('carousel', 38, 50));
  assert.equal(site.warned.at(-1), '');
});
