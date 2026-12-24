/**
 * Fingers and building together, on the real park and its rules: a finger that is off its aim puts down what was
 * lit, and what stands there can be moved and taken away without ever losing it. Only the picture is not there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { openSite } from './fake-site.js';
import { packPark, readPark } from '../../src/core/park/index.js';

/** The same numbers on every run. */
function dice(seed) {
  let state = seed;
  return (low, high) => {
    state = (state * 48271) % 2147483647;
    return low + (state / 2147483647) * (high - low);
  };
}

const where = (park) => JSON.stringify([
  park.state.rides.map((ride) => [ride.id, ride.x, ride.y]),
  park.state.things.map((thing) => [thing.id, thing.tile]),
]);

test('2000 tries: a finger up to 24 px off its aim puts down what was lit, and nothing when it did not fit', () => {
  const site = openSite();
  const roll = dice(20260);
  const kinds = [['rides', 'carousel'], ['rides', 'teacups'], ['rides', 'caterpillar-train'], ['green', 'tulip'], ['green', 'tree'], ['green', 'bin']];
  let done = 0;
  let refused = 0;
  for (let n = 0; n < 2000; n++) {
    const [tab, kind] = kinds[Math.floor(roll(0, kinds.length))];
    site.building.tab(tab);
    site.building.item(kind);
    const aim = [roll(40, 335), roll(120, 520)];
    const off = () => {
      const angle = roll(0, 7);
      const far = roll(0, 24);
      return [aim[0] + far * Math.cos(angle), aim[1] + far * Math.sin(angle)];
    };
    const finger = site.glass.finger(1).down(...off());
    // Some only tap; some tremble; some look around before they let go.
    const moves = Math.floor(roll(0, 4));
    for (let i = 0; i < moves; i++) finger.move(...off());
    const lit = site.ghost;
    assert.ok(lit, 'something is lit under the finger');
    const before = where(site.park);
    finger.up(...off());
    if (lit.fits) {
      const made = [...site.park.state.rides, ...site.park.state.things].filter((stay) => !before.includes(`[${stay.id},`));
      assert.equal(made.length, 1, `try ${n}: one ${kind} was put down`);
      assert.equal(made[0].kind, kind);
      assert.deepEqual(site.cornerOf(made[0]), [lit.x, lit.y], `try ${n}: where it was lit`);
      done += 1;
      site.building.undo();
    } else {
      assert.equal(where(site.park), before, `try ${n}: nothing, and no punishment`);
      refused += 1;
    }
    site.building.close();
  }
  assert.ok(done > 800 && refused > 0, `${done} put down, ${refused} refused`);
});

test('a ride is picked up with a tap and put elsewhere, or back where it was by a second tap', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  const home = [carousel.x, carousel.y];
  const [sx, sy] = site.middle(carousel);

  site.tap(sx, sy);
  assert.equal(site.building.chosen, 'carousel', 'it is in the hand');
  assert.deepEqual([site.ghost.x, site.ghost.y], home);
  site.tap(sx, sy);
  assert.equal(site.building.chosen, null);
  assert.equal(site.ghost, null);
  assert.deepEqual([site.rides[0].x, site.rides[0].y], home, 'nothing moved');

  site.tap(sx, sy);
  site.tap(...site.screen(37, 50));
  assert.equal(site.building.chosen, null);
  assert.notDeepEqual([site.rides[0].x, site.rides[0].y], home);
  assert.equal(site.park.state.cart, 2, 'moving costs nothing');
});

test('a ride that is dragged can move by a single tile', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  const [sx, sy] = site.middle(carousel);
  site.tap(sx, sy);
  const [tx, ty] = site.screen(carousel.x + 2.5, carousel.y + 2);
  const finger = site.glass.finger(1).down(sx, sy);
  finger.move(sx + 14, sy + 4).move(tx, ty).up();
  assert.deepEqual([site.rides[0].x, site.rides[0].y], [carousel.x + 1, carousel.y]);
});

test('a long press brings the bin, and only the second tap takes away: the ride goes back on the cart', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  const [sx, sy] = site.middle(carousel);

  site.long(sx, sy);
  assert.equal(site.marks.shown.bin.label.length > 0, true);
  assert.equal(site.rides.length, 1, 'a long press alone takes nothing');
  site.tap(...site.screen(38, 50));
  assert.equal(site.marks.shown.bin, null, 'a tap elsewhere lets it be');
  assert.equal(site.rides.length, 1);
  assert.deepEqual([site.rides[0].x, site.rides[0].y], [carousel.x, carousel.y], 'and moves nothing');

  site.long(sx, sy);
  site.tap(sx, sy);
  assert.equal(site.rides.length, 0);
  assert.equal(site.park.state.cart, 3);
  assert.ok(site.sounds.includes('remove'));
  site.building.undo();
  assert.equal(site.rides.length, 1, 'and even that can be taken back');
});

test('the bin itself is the second tap too', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  site.long(...site.middle(carousel));
  site.marks.shown.bin.onRemove();
  assert.equal(site.rides.length, 0);
});

test('a long press that goes on into a drag carries it away, without a bin', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  const [sx, sy] = site.middle(carousel);
  const finger = site.glass.finger(1).down(sx, sy);
  site.glass.wait(600);
  assert.ok(site.marks.shown.bin);
  finger.move(...site.screen(36, 49)).move(...site.screen(38, 49));
  assert.equal(site.marks.shown.bin, null);
  finger.up();
  assert.equal(site.rides.length, 1);
  assert.notEqual(site.rides[0].x, carousel.x);
});

test('flowers stay in the hand for the next one; a ride does not', () => {
  const site = openSite();
  site.building.tab('green');
  site.building.item('tulip');
  site.tap(...site.screen(27.5, 42.5));
  site.tap(...site.screen(28.5, 42.5));
  assert.equal(site.park.state.things.length, 2);
  assert.equal(site.building.chosen, 'tulip');
  site.building.item('tulip');
  assert.equal(site.building.chosen, null);
  // A small thing is found also a little beside it.
  const [sx, sy] = site.screen(27.5, 42.5);
  site.tap(sx + 14, sy - 6);
  assert.equal(site.building.chosen, 'tulip');
});

test('a somebody under the finger is followed, not built on', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  site.body = true;
  assert.equal(site.building.tap(...site.middle(carousel)), false);
  site.long(...site.middle(carousel));
  assert.equal(site.marks.shown.bin, null);
});

test('a stroke lays a path that can be walked, and a long press on it takes a tile up again', () => {
  const site = openSite();
  site.building.tab('path');
  const finger = site.glass.finger(1).down(...site.screen(32.5, 44.5));
  finger.move(...site.screen(29.5, 44.5));
  assert.ok(site.ghost.line.length >= 3, 'lit while it is drawn');
  finger.move(...site.screen(27.5, 44.5)).up();
  const laid = site.park.state.paths.size;
  assert.ok(laid >= 4, `${laid}`);
  assert.ok(site.sounds.includes('path'));

  site.long(...site.screen(27.5, 44.5));
  assert.ok(site.marks.shown.bin);
  site.tap(...site.screen(27.5, 44.5));
  assert.equal(site.park.state.paths.size, laid - 1);
});

test('the sun stands still while a finger builds, and goes on when it is done', () => {
  const site = openSite();
  site.sun.running = true;
  site.building.tab('rides');
  site.building.item('carousel');
  assert.equal(site.sun.running, false);
  site.tap(...site.screen(30, 46));
  assert.equal(site.sun.running, true);
});

test('with an empty bench Pip offers the friend of another stall, and only the yes moves them', () => {
  const site = openSite();
  site.put('rides', 'carousel', 24, 46);
  const ice = site.put('stalls', 'icecream', 26, 44);
  site.put('stalls', 'chips', 37, 44);
  assert.equal(site.park.friends().free, 0);

  site.building.tab('stalls');
  site.building.item('drinks');
  site.tap(...site.screen(26.5, 49.5));
  assert.equal(site.park.state.things.length, 2, 'not yet');
  assert.equal(site.said.at(-1).options.offer.kind, ice.kind);
  site.said.at(-1).options.offer.onYes();
  assert.equal(site.park.state.things.filter((thing) => thing.until === undefined && !thing.shut).length, 2);
  assert.ok(site.park.state.things.some((thing) => thing.kind === 'drinks'));
  assert.equal(site.building.chosen, null);
});

test('by keyboard: walk, choose, put down, pick up, throw away, let go', () => {
  const site = openSite();
  site.building.tab('rides');
  site.building.item('carousel');
  for (const key of ['ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']) site.glass.key(key);
  assert.ok(site.ghost, 'the place lights up under the marker');
  assert.ok(site.marks.shown.cursor);
  const lit = [site.ghost.x, site.ghost.y];
  site.glass.key('Enter');
  assert.deepEqual([site.rides[0].x, site.rides[0].y], lit);

  site.glass.key('Enter');
  assert.equal(site.building.chosen, 'carousel');
  site.glass.key('Escape');
  assert.equal(site.building.chosen, null);
  assert.equal(site.rides.length, 1);

  site.glass.key('ArrowUp');
  site.glass.key('Delete');
  assert.ok(site.marks.shown.bin);
  site.glass.key('Enter');
  assert.equal(site.rides.length, 0);
});

test('the keyboard draws a path from one Enter to the next', () => {
  const site = openSite();
  site.building.tab('path');
  site.glass.key('ArrowDown');
  site.glass.key('Enter');
  for (let i = 0; i < 6; i++) site.glass.key('ArrowLeft');
  assert.ok(site.ghost.line.length >= 2);
  site.glass.key('Enter');
  assert.ok(site.park.state.paths.size >= 3);
});

test('while the sun runs, between two ticks, what is put down and taken away can still be read back', () => {
  const site = openSite();
  site.desk.t = 12.7;
  const readBack = () => readPark(packPark(site.park.state));
  const carousel = site.put('rides', 'carousel', 24, 46);
  assert.ok(carousel && Number.isInteger(carousel.opens), 'put down on a whole tick');
  assert.ok(readBack());
  site.desk.t = 40.2;
  site.long(...site.middle(carousel));
  site.marks.shown.bin.onRemove();
  assert.equal(site.rides.length, 0);
  assert.ok(readBack());
  site.building.undo();
  assert.ok(readBack());
});

test('the tiles that would be taken are edged while the place is lit, and only then', () => {
  const site = openSite();
  site.building.tab('rides');
  site.building.item('carousel');
  const finger = site.glass.finger(1).down(...site.screen(24, 46));
  const { at, fits } = site.marks.shown.lot;
  const { x, y } = site.ghost;
  assert.equal(fits, site.ghost.fits);
  assert.deepEqual(at(), [[x, y], [x + 3, y], [x + 3, y + 4], [x, y + 4]].map(([u, v]) => site.screen(u, v)));
  finger.up();
  assert.equal(site.marks.shown.lot, null);
});
