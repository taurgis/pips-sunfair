import test from 'node:test';
import assert from 'node:assert/strict';
import { createPark, packPark, readPark } from '../../../src/core/park/index.js';
import { N, tileOf } from '../../../src/shared/iso.js';
import { richState } from './parks.js';
import { loop, spot } from './water.js';

const carousel = { do: /** @type {const} */ ('ride'), kind: 'carousel', x: 28, y: 52 };

/** A full park and ten things that a child does in it: a coaster, a lake, a bridge, a ride moved and one taken away among them. */
function tenSteps() {
  const park = createPark(richState());
  for (const [kind, x, y] of /** @type {[string, number, number][]} */ ([['carousel', 28, 52], ['teacups', 24, 58], ['giraffe-slide', 50, 53]])) {
    assert.ok(park.ask({ do: 'ride', kind, x, y }, 0).ok);
  }
  const ride = (kind) => park.state.rides.find((one) => one.kind === kind && one.until === undefined);
  let [x, y] = [0, 0];
  const bridge = () => Array.from({ length: 9 }, (_, i) => (y + 2) * N + x - 2 + i);
  const steps = [
    () => ({ do: 'track', line: Array.from({ length: 12 }, (_, i) => [25 + i, 45]) }),
    () => {
      [x, y] = /** @type {[number, number]} */ (spot(park, 5, 5));
      return { do: 'water', tiles: loop(x, y, 5, 5) };
    },
    () => ({ do: 'path', tiles: bridge() }),
    () => ({ do: 'move', id: ride('carousel').id, x: 22, y: 50 }),
    () => ({ do: 'remove', id: ride('teacups').id }),
    () => ({ do: 'paint', id: ride('giraffe-slide').id, paint: 3 }),
    () => ({ do: 'theme', theme: 'winter' }),
    () => ({ do: 'thing', kind: 'tree', x: 36, y: 50 }),
    () => ({ do: 'dry', tiles: [y * N + x] }),
    () => ({ do: 'thing', kind: 'bin', x: 30, y: 54 }),
  ];
  const seen = [packPark(park.state)];
  for (const [i, step] of steps.entries()) {
    const what = /** @type {any} */ (step());
    const answer = park.ask(what, 100 + i * 40);
    assert.ok(answer.ok, `step ${i}, ${what.do}: ${JSON.stringify(answer)}`);
    seen.push(packPark(park.state));
  }
  assert.equal(new Set(seen).size, seen.length, 'every step changed the park');
  assert.ok(ride('coaster') && park.state.water.size && bridge().some((tile) => park.state.water.has(tile) && park.state.paths.has(tile)), 'a bridge');
  return { park, seen };
}

test('ten steps back and ten forward again, as fast as a finger can, and the park is exactly as it was', () => {
  const { park, seen } = tenSteps();
  const day = park.dayInput();
  assert.equal(park.canRedo, false);
  for (let times = 0; times < 3; times++) {
    for (let i = seen.length - 2; i >= 0; i--) {
      assert.ok(park.undo());
      if (i) assert.equal(packPark(park.state), seen[i], `back to step ${i}`);
      assert.equal(park.canRedo, true);
    }
    for (let i = 1; i < seen.length; i++) {
      assert.ok(park.redo());
      assert.equal(packPark(park.state), seen[i], `forward to step ${i}`);
    }
    assert.equal(park.canRedo, false);
    assert.equal(park.redo(), false);
    assert.deepEqual(park.dayInput(), day, 'and it gives the same day');
  }
  assert.equal(packPark(readPark(packPark(park.state))), seen.at(-1));
});

test('something put down after undoing too much loses nothing: the second step back gives the park as it was', () => {
  const { park, seen } = tenSteps();
  while (park.undo()) { /* everything back, by a finger that does not stop */ }
  const emptied = packPark(park.state);
  assert.ok(park.ask({ do: 'thing', kind: 'flag', x: 30, y: 57 }, 600).ok);
  const slip = packPark(park.state);
  assert.equal(park.canRedo, false, 'there is nothing forward any more');
  assert.ok(park.undo());
  assert.equal(packPark(park.state), emptied, 'the first step back takes the slip away, as it always did');
  assert.ok(park.undo());
  assert.equal(packPark(park.state), seen.at(-1), 'the second one gives everything back');
  // and from there the steps go back one by one, the same way as before
  for (let i = seen.length - 2; i > 0; i--) {
    park.undo();
    assert.equal(packPark(park.state), seen[i], `back to step ${i}`);
  }
  for (let i = 0; i < 40 && park.redo(); i++) { /* forward to where it started */ }
  assert.equal(packPark(park.state), slip);
});

test('going back and forth for a long time keeps a bounded number of steps', () => {
  const park = createPark(richState());
  for (let i = 0; i < 100; i++) {
    for (let n = 0; n < 8; n++) park.undo();
    assert.ok(park.ask({ do: 'paint', id: 1, paint: 1 + (i % 2) }, 0).ok || park.ask(carousel, 0).ok);
  }
  let steps = 0;
  while (park.undo()) steps++;
  assert.ok(steps <= 400, `${steps} steps`);
});

test('the sun let go between a step back and a step forward: what comes forward is there from that hour', () => {
  const park = createPark();
  park.ask(carousel, 800);
  park.undo();
  park.turnedTo(200);
  assert.ok(park.redo());
  assert.equal(park.state.rides[0].opens, 200);
});

test('an area that was opened stays open, also after a step forward', () => {
  const park = createPark();
  park.evening({ visitors: 0, rode: 0, happy: 0, hearts: 210, wishes: [] });
  park.ask(carousel, 0);
  park.undo();
  assert.ok(park.ask({ do: 'open', area: 'garden' }, 0).ok);
  assert.equal(park.canRedo, true, 'opening is no step of its own');
  assert.ok(park.redo());
  assert.deepEqual(park.state.rides.map((ride) => ride.kind).sort(), ['carousel', 'elephant']);
  assert.ok(park.state.rides[1].gate !== tileOf(0, 0));
  park.undo();
  assert.deepEqual(park.state.rides.map((ride) => ride.kind), ['elephant']);
});

test('a new morning leaves nothing to go forward to', () => {
  const park = createPark();
  park.ask(carousel, 0);
  park.undo();
  park.morning('plain');
  assert.equal(park.canRedo, false);
  assert.equal(park.canUndo, false);
});
