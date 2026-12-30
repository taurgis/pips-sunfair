/**
 * Fingers and building together, on the real park and its rules: a finger that is off its aim puts down what was
 * lit, and what stands there can be moved and taken away without ever losing it. Only the picture is not there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fourSides, openSite } from './fake-site.js';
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

const TURNED = ['carousel', 'teacups', 'caterpillar-train'];

test('5000 tries: a finger up to 24 px off its aim puts down what was lit, nothing when it did not fit or slid further', () => fourSides(TURNED, () => {
  const site = openSite();
  const roll = dice(20260);
  const kinds = [['rides', 'carousel'], ['rides', 'teacups'], ['rides', 'caterpillar-train'], ['green', 'tulip'], ['green', 'tree'], ['green', 'bin']];
  let done = 0;
  let refused = 0;
  let pushed = 0;
  const ways = new Set();
  for (let n = 0; n < 5000; n++) {
    const [tab, kind] = kinds[Math.floor(roll(0, kinds.length))];
    site.building.tab(tab);
    site.building.item(kind);
    const aim = [roll(40, 335), roll(120, 520)];
    const off = () => {
      const angle = roll(0, 7);
      const far = roll(0, 24);
      return [aim[0] + far * Math.cos(angle), aim[1] + far * Math.sin(angle)];
    };
    const landed = off();
    const finger = site.glass.finger(1).down(...landed);
    // Some only tap; some tremble; some look around before they let go.
    const moves = Math.floor(roll(0, 4));
    let slid = false;
    for (let i = 0; i < moves; i++) {
      const to = off();
      slid ||= Math.hypot(to[0] - landed[0], to[1] - landed[1]) >= 24;
      finger.move(...to);
    }
    const lit = site.ghost;
    if (slid) {
      const before = where(site.park);
      assert.equal(lit, null, 'a finger that pushes the park lights nothing');
      finger.up(...off());
      assert.equal(where(site.park), before, `try ${n}: and puts nothing down`);
      assert.equal(site.building.chosen, kind, 'it is still in the hand');
      pushed += 1;
      site.building.close();
      continue;
    }
    assert.ok(lit && (moves || site.under(lit, ...landed)), `try ${n}: something is lit, where the finger is and not further on`);
    const before = where(site.park);
    finger.up(...off());
    if (lit.fits) {
      const made = [...site.park.state.rides, ...site.park.state.things].filter((stay) => !before.includes(`[${stay.id},`));
      assert.equal(made.length, 1, `try ${n}: one ${kind} was put down`);
      assert.equal(made[0].kind, kind);
      assert.deepEqual(site.cornerOf(made[0]), [lit.x, lit.y], `try ${n}: where it was lit`);
      assert.equal(made[0].face ?? 0, lit.face ?? 0, `try ${n}: and looking the way it was lit`);
      ways.add(lit.face ?? 0);
      done += 1;
      site.building.undo();
    } else {
      assert.equal(where(site.park), before, `try ${n}: nothing, and no punishment`);
      refused += 1;
    }
    site.building.close();
  }
  assert.ok(done > 800 && refused > 0 && pushed > 100, `${done} put down, ${refused} refused, ${pushed} pushed the park`);
  assert.ok(ways.size > 1, `ways ${[...ways]}`);
}));

test('until a kind can be drawn from all sides it has no Turn button, and R leaves it', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  if (!site.marks.shown.tools) site.tap(...site.middle(carousel));
  assert.deepEqual(site.marks.shown.tools.tools.map((tool) => tool.name), ['move', 'remove']);
  const before = packPark(site.park.state);
  site.glass.key('r');
  assert.equal(packPark(site.park.state), before);
});

test('a tap chooses a ride and shows its buttons; it moves only after Move, and a tap on itself lets it be', () => fourSides(['carousel'], () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  const home = [carousel.x, carousel.y];
  const [sx, sy] = site.middle(carousel);
  const buttons = () => site.marks.shown.tools?.tools.map((tool) => tool.name) ?? [];

  site.tap(...site.screen(38, 50));
  assert.deepEqual(buttons(), [], 'a tap on the grass lets go');
  site.tap(sx, sy);
  assert.deepEqual(buttons(), ['turn', 'move', 'remove']);
  assert.equal(site.building.chosen, null, 'it is not in the hand');
  assert.equal(site.ghost, null);
  site.tap(...site.screen(38, 50));
  assert.deepEqual(buttons(), []);
  assert.deepEqual([site.rides[0].x, site.rides[0].y], home, 'a tap elsewhere moves nothing');

  site.tap(sx, sy);
  site.button('move');
  assert.equal(site.building.chosen, 'carousel', 'it is in the hand');
  assert.deepEqual([site.ghost.x, site.ghost.y], home);
  site.tap(sx, sy);
  assert.equal(site.building.chosen, null);
  assert.equal(site.ghost, null);
  assert.deepEqual([site.rides[0].x, site.rides[0].y], home, 'nothing moved');

  site.button('move');
  site.tap(...site.screen(37, 50));
  assert.equal(site.building.chosen, null);
  assert.notDeepEqual([site.rides[0].x, site.rides[0].y], home);
  assert.equal(site.park.state.cart, 2, 'moving costs nothing');
}));

test('Turn turns it where it stands, four times brings everything back, and each is one step of undo', () => {
  fourSides(['carousel', 'caterpillar-train', 'icecream', 'teacups'], () => {
    for (const [tab, kind] of [['rides', 'carousel'], ['rides', 'caterpillar-train'], ['stalls', 'icecream']]) {
      const site = openSite();
      if (tab === 'stalls') site.put('rides', 'teacups', 37, 48);
      const stay = site.put(tab, kind, 24, 46);
      if (!site.marks.shown.tools) site.tap(...site.middle(stay));
      const there = () => [...site.park.state.rides, ...site.park.state.things].find((other) => other.kind === kind && other.until === undefined);
      const states = [packPark(site.park.state)];
      for (let n = 1; n <= 4; n++) {
        const face = there().face ?? 0;
        site.button('turn');
        assert.equal(there().face ?? 0, (face + 1) % 4, `${kind}, turn ${n}`);
        const [[x0, y0], [x1, y1]] = [site.middle(stay), site.middle(there())];
        assert.ok(Math.hypot(x1 - x0, y1 - y0) < 150, `${kind} stays where it was`);
        states.push(packPark(site.park.state));
      }
      assert.equal(states[4], states[0], `${kind} is back, with its path`);
      for (let n = 3; n >= 0; n--) {
        site.building.undo();
        assert.equal(packPark(site.park.state), states[n], `${kind}, undo to ${n}`);
      }
    }
  });
});

test('the key R turns what is in the hand too, and then the park keeps that way', () => fourSides(['carousel', 'icecream'], () => {
  const site = openSite();
  site.building.tab('stalls');
  site.put('rides', 'carousel', 24, 46);
  site.building.tab('stalls');
  site.building.item('icecream');
  site.glass.key('ArrowRight');
  const way = site.ghost.face ?? 0;
  site.glass.key('r');
  assert.equal(site.ghost.face ?? 0, (way + 1) % 4);
  site.glass.key('ArrowLeft');
  assert.equal(site.ghost.face ?? 0, (way + 1) % 4);
  site.walk();
  site.glass.key('Enter');
  assert.equal(site.park.state.things[0].face ?? 0, (way + 1) % 4);
}));

test('a finger that starts on what is selected carries it, also by a single tile; elsewhere it pushes the park', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  const [sx, sy] = site.middle(carousel);
  const pull = () => {
    const [tx, ty] = site.screen(carousel.x + 2.5, carousel.y + 2);
    site.glass.finger(1).down(sx, sy).move(sx + 14, sy + 4).move(tx, ty).up();
  };
  site.tap(...site.screen(38, 50));
  const eye = { ...site.desk.camera.value };
  site.glass.finger(1).down(...site.screen(34, 52)).move(...site.screen(35, 53)).up();
  assert.deepEqual([site.rides[0].x, site.rides[0].y], [carousel.x, carousel.y], 'not selected: nothing moves');
  Object.assign(site.desk.camera.value, eye);
  site.tap(sx, sy);
  pull();
  assert.deepEqual([site.rides[0].x, site.rides[0].y], [carousel.x + 1, carousel.y]);
});

test('Take away takes it away at once: the ride goes back on the cart, and undo brings it back', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  if (!site.marks.shown.tools) site.tap(...site.middle(carousel));
  site.button('remove');
  assert.equal(site.rides.length, 0);
  assert.equal(site.park.state.cart, 3);
  assert.equal(site.marks.shown.tools, null);
  assert.ok(site.sounds.includes('remove'));
  site.building.undo();
  assert.equal(site.rides.length, 1, 'and even that can be taken back');
});

test('a long press takes nothing and moves nothing, and leaves it selected', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  site.tap(...site.screen(38, 50));
  site.long(...site.middle(carousel));
  assert.ok(site.marks.shown.tools);
  assert.deepEqual([site.rides[0].x, site.rides[0].y], [carousel.x, carousel.y]);
});

test('a long press that goes on into a drag carries it away', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  site.tap(...site.screen(38, 50));
  const finger = site.glass.finger(1).down(...site.middle(carousel));
  site.glass.wait(600);
  finger.move(...site.screen(36, 49)).move(...site.screen(38, 49));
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
  assert.deepEqual(site.marks.shown.tools.tools.map((tool) => tool.name), ['move', 'remove'], 'a flower does not turn');
});

test('with a bin in the hand the park is pushed, a tap puts it down there, and the next push leaves it in the hand', () => {
  const site = openSite();
  site.building.tab('green');
  site.building.item('bin');
  const things = () => site.park.state.things.length;
  const slide = (dx, dy) => {
    const from = site.desk.camera.value.x - site.desk.camera.value.y;
    site.glass.finger(1).down(190, 330).move(190 + dx / 2, 330 + dy / 2).move(190 + dx, 330 + dy).up();
    assert.notEqual(site.desk.camera.value.x - site.desk.camera.value.y, from, 'the park moved');
    assert.equal(site.ghost, null);
    site.glass.wait(500);
  };
  for (let n = 0; n < 3; n++) {
    slide(n % 2 ? 90 : -90, 0);
    assert.equal(things(), n);
    site.tap(...site.green('bin', ...site.desk.painter.toTile(190, 330 + n * 40)));
    assert.equal(things(), n + 1);
    assert.equal(site.building.chosen, 'bin');
  }
});

test('what is carried with Move comes along with a finger that lands on it; any other finger pushes the park', () => {
  const site = openSite();
  const carousel = site.put('rides', 'carousel', 24, 46);
  if (!site.marks.shown.tools) site.tap(...site.middle(carousel));
  site.button('move');
  const stands = () => [site.rides[0].x, site.rides[0].y];
  const [x, y] = site.middle(carousel);
  site.glass.finger(1).down(x + 110, y + 90).move(x + 60, y + 90).move(x + 40, y + 90).up();
  assert.deepEqual(stands(), [carousel.x, carousel.y]);
  assert.equal(site.building.chosen, 'carousel');
  assert.deepEqual([site.ghost.x, site.ghost.y], [carousel.x, carousel.y], 'it stays lit where it stands');
  site.glass.wait(500);
  site.glass.finger(1).down(...site.middle(carousel)).move(...site.screen(34, 49)).move(...site.screen(38, 49)).up();
  assert.notDeepEqual(stands(), [carousel.x, carousel.y]);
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
  site.tap(...site.green('carousel', 30, 46));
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
  site.walk();
  assert.ok(site.ghost, 'the place lights up under the marker');
  assert.ok(site.marks.shown.cursor);
  const lit = [site.ghost.x, site.ghost.y];
  site.glass.key('Enter');
  assert.deepEqual([site.rides[0].x, site.rides[0].y], lit);

  site.glass.key('Escape');
  site.glass.key('ArrowUp');
  site.glass.key('Enter');
  assert.ok(site.marks.shown.tools, 'the first Enter selects');
  site.glass.key('Enter');
  assert.equal(site.building.chosen, 'carousel', 'the second takes it into the hand');
  site.glass.key('Escape');
  assert.equal(site.building.chosen, null);
  assert.equal(site.rides.length, 1);

  site.building.tap(...site.middle(site.rides[0]));
  site.glass.key('ArrowUp');
  site.glass.key('Delete');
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
  site.tap(...site.middle(carousel));
  site.button('remove');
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
  const [w, h] = site.ghost.face ? [4, 3] : [3, 4];
  assert.equal(fits, site.ghost.fits);
  assert.deepEqual(at(), [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => site.screen(u, v)));
  finger.up();
  assert.ok(site.marks.shown.lot && site.marks.shown.tools, 'then the edge says what is selected');
  site.building.close();
  assert.equal(site.marks.shown.lot, null);
});
