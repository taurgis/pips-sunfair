/**
 * A coaster drawn where it cannot come does not go and stand somewhere else: it stays there, red, and the child carries it
 * to where it fits, as with any ride.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { openSite } from './fake-site.js';
import { createPark } from '../../src/core/park/index.js';
import { newState } from '../../src/core/park/state.js';

/** A round drawn on the free island where the track finds no room. */
const ring = (cx, cy, r = 5) => Array.from({ length: 25 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2;
  return /** @type {[number, number]} */ ([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
});

/** The free island with that round drawn on it, red in the hand. */
function drawnRed() {
  const site = openSite();
  site.park = createPark(newState('free'));
  const queue = [];
  globalThis.window.requestAnimationFrame = (call) => queue.push(call);
  globalThis.document.body ??= /** @type {any} */ ({ classList: { contains: () => false } });
  const flush = () => {
    for (let n = 0; queue.length && n < 20000; n++) queue.shift()();
  };
  site.building.tab('track');
  site.building.line(ring(32, 39).map(([x, y]) => site.screen(x, y)), true);
  flush();
  const coasters = () => site.rides.filter((ride) => ride.kind === 'coaster');
  /** The middle of the station of the red one, on the screen. */
  const station = () => site.screen(site.ghost.x + 2, site.ghost.y + 1);
  return { site, flush, coasters, station };
}

test('a line that finds no room stays where it was drawn, red, with what is in the way marked and Pip saying so', () => {
  const { site, coasters } = drawnRed();
  assert.equal(coasters().length, 0, 'nothing is laid, here or anywhere else');
  assert.deepEqual([site.ghost.kind, site.ghost.fits], ['coaster', false]);
  const { x, y } = site.ghost.coaster;
  const middle = (all) => (Math.min(...all) + Math.max(...all)) / 2;
  assert.ok(Math.hypot(middle([...x]) - 32, middle([...y]) - 39) <= 2, 'its rails are where the finger drew');
  assert.ok(site.marks.shown.lot.blocked().length > 0);
  assert.equal(site.warned.at(-1), 'coaster-carry');
  assert.equal(site.building.holds, true);
  assert.deepEqual(site.marks.shown.tools.tools.map((tool) => tool.name), ['remove']);
});

test('a finger takes it along, and where it is green letting go lays it there', () => {
  const { site, flush, coasters, station } = drawnRed();
  const [sx, sy] = station();
  const [tx, ty] = site.desk.painter.toTile(sx, sy);
  const finger = site.glass.finger(1).down(sx, sy);
  // a few tiles further there is room
  for (let i = 1; i <= 4; i++) {
    finger.move(...site.screen(tx + i / 2, ty + i / 2));
    flush();
  }
  assert.equal(site.ghost.fits, true);
  assert.equal(site.warned.at(-1), '');
  assert.equal(coasters().length, 0, 'not while the finger holds it');
  const { x, y } = site.ghost.coaster;
  const middle = (all) => (Math.min(...all) + Math.max(...all)) / 2;
  assert.ok(Math.hypot(middle([...x]) - 34, middle([...y]) - 41) <= 5, 'its rails are where the finger has taken it');
  const lit = [site.ghost.x, site.ghost.y];
  finger.up();
  flush();
  assert.deepEqual(coasters().map((ride) => [ride.x, ride.y]), [lit], 'what lit up is what was laid');
  assert.equal(site.ghost, null);
  assert.equal(site.marks.shown.lot, null);
  assert.equal(site.building.holds, false);
});

test('let go on red it stays there, still in the hand, and the bin gives it up', () => {
  const { site, flush, coasters, station } = drawnRed();
  const [x, y] = [site.ghost.x, site.ghost.y];
  const [sx, sy] = station();
  const [tx, ty] = site.desk.painter.toTile(sx, sy);
  // far up, into the clouds and the sea
  site.glass.finger(1).down(sx, sy).move(...site.screen(tx, ty - 20)).move(...site.screen(tx, ty - 40)).up();
  flush();
  assert.equal(coasters().length, 0);
  assert.equal(site.ghost.fits, false);
  assert.notDeepEqual([site.ghost.x, site.ghost.y], [x, y]);
  assert.equal(site.building.holds, true);
  site.button('remove');
  assert.equal(site.ghost, null);
  assert.equal(site.building.holds, false);
  assert.equal(coasters().length, 0);
});

test('the keys carry it too: the marker takes it along and Enter lays it where it is green', () => {
  const { site, flush, coasters } = drawnRed();
  // the first arrow puts the marker on it, the others take it two tiles along and two down
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown']) {
    site.glass.key(key);
    flush();
  }
  assert.equal(site.ghost.fits, true);
  site.glass.key('Enter');
  flush();
  assert.equal(coasters().length, 1);
});
