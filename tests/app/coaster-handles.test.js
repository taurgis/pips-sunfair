/** @file The handles on the hills: only where a hill can move, clear of each other, and gone with the coaster tool. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHandles } from '../../src/app/coaster-handles.js';
import { createGestures } from '../../src/app/coach-gestures.js';
import { createLessons } from '../../src/app/coach-lessons.js';
import { readSigns } from '../../src/core/coaster/signs.js';
import { readTrack, trackOf } from '../../src/core/coaster/index.js';
import { createPark, hillWays } from '../../src/core/park/index.js';
import { toPixel } from '../../src/shared/iso.js';
import { FILLS, makePark, openTiles } from '../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../tools/coaster/strokes.mjs';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** A park with a drawn coaster, in which it was laid by asking. */
function parkWithCoaster() {
  const [, fill] = FILLS.entries().next().value;
  for (let i = 0; i < 40; i++) {
    const state = makePark(1, fill.rides, fill.things).state;
    const park = createPark({ ...state, cart: Math.max(1, state.cart), known: [...new Set([...state.known, 'coaster'])] });
    if (!trackOf(stroke(i, openTiles(park), KINDS[i % KINDS.length]), park).ok) continue;
    if (park.ask({ do: 'track', line: stroke(i, openTiles(park), KINDS[i % KINDS.length]) }, 0).ok) return park;
  }
  return assert.fail('no coaster');
}

const run = (steps) => {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
};

test('a hill has ways only where a pull of a tile moves it', () => {
  const park = parkWithCoaster();
  const ride = park.state.rides.find((other) => other.track);
  const { hills } = readTrack(ride.track.points);
  const ways = run(hillWays(park, ride.id));
  assert.equal(ways.length, hills.length);
  for (const [hill, way] of ways.entries()) {
    for (const [by, track] of [[1, way.up], [-1, way.down]]) {
      assert.equal(park.can({ do: 'hill', id: ride.id, hill, by }).ok, Boolean(track), `hill ${hill} by ${by}`);
    }
  }
  assert.deepEqual(run(hillWays(park, 999)), []);
});

/** The handles over that park, with a screen that is the flat picture itself. */
function setUp() {
  const browser = installBrowser();
  Object.assign(browser.window, { innerWidth: 1024, innerHeight: 768 });
  const park = parkWithCoaster();
  const root = browser.document.createElement('div');
  browser.document.body.append(root);
  Object.assign(root, { prepend: (node) => root.append(node) });
  const shown = () => root.children.filter((node) => node.className === 'coaster-handle');
  const waiting = [];
  const tool = { on: true, drawing: false };
  const [first] = readTrack(park.state.rides.find((ride) => ride.track).track.points).hills;
  const [cx, cy] = toPixel(first.x, first.y, first.height);
  const desk = { park, ui: { root }, painter: { toScreen: (x, y, h) => toPixel(x, y, h).map((v, i) => v - [cx, cy][i] + 300) } };
  const handles = createHandles(/** @type {any} */ (desk), {
    shows: () => tool.on, busy: () => tool.drawing, frame: (call) => waiting.push(call), now: () => 0,
  });
  const picture = () => waiting.splice(0).forEach((call) => call());
  return { park, handles, shown, picture, tool };
}

test('the handles come on the hills that can move, clear of each other, and go with the tool', () => {
  const { park, handles, shown, picture, tool } = setUp();
  handles.show();
  for (let i = 0; i < 2000; i++) picture();
  const ways = run(hillWays(park, park.state.rides.find((ride) => ride.track).id));
  const movable = ways.filter((way) => way.up || way.down).length;
  assert.ok(movable > 0);
  assert.ok(shown().length > 0 && shown().length <= movable);
  assert.equal(handles.under(300, 300)?.hill, 0, 'the top of the lift is under the finger');
  assert.equal(handles.under(5000, 5000), null);
  tool.drawing = true;
  picture();
  assert.equal(shown().length, 0, 'none while a line is drawn');
  tool.drawing = false;
  picture();
  assert.ok(shown().length > 0);
  tool.on = false;
  picture();
  picture();
  assert.equal(shown().length, 0);
});

test('the first time, the hand pulls a handle the way it goes, with the rails of that lit', () => {
  const learnt = new Set();
  const node = {
    isConnected: true, pulled: { lit: true }, getAttribute: () => 'up',
    getBoundingClientRect: () => ({ left: 100, top: 200, width: 44, height: 44 }),
  };
  const know = {
    learnt: (name) => learnt.has(name), tab: () => 'track', rail: () => 'coaster', tapped: () => false,
    root: () => ({ querySelector: (query) => (query === '[data-pull]' ? node : null) }),
    gestures: {}, first: {},
  };
  const desk = { park: { state: { rides: [], things: [], known: [] } } };
  const lessons = createLessons(/** @type {any} */ (desk), /** @type {any} */ (know));
  const lesson = lessons.now(3);
  assert.equal(lesson?.id, 'pull');
  assert.equal(lesson.say, undefined, 'no words');
  assert.deepEqual(lesson.ghost, { coaster: node.pulled });
  assert.deepEqual(/** @type {any} */ (lesson.hand).way(), [[122, 222], [122, 152]]);
  learnt.add('pull');
  assert.notEqual(lessons.now(3)?.id, 'pull');
});

test('once the handles are known, the hand draws the next coaster with a curl in it', () => {
  globalThis.window = /** @type {any} */ ({ innerWidth: 1024, innerHeight: 768 });
  const learnt = new Set();
  const know = {
    learnt: (name) => learnt.has(name), tab: () => 'track', rail: () => 'coaster', tapped: () => false, root: () => null,
    gestures: createGestures(/** @type {any} */ ({})), first: {},
  };
  const state = { rides: [], things: [], known: ['coaster'], day: 3 };
  const desk = { park: { state }, t: 100 };
  const lessons = createLessons(/** @type {any} */ (desk), /** @type {any} */ (know));
  assert.notEqual(lessons.now(3)?.id, 'curl', 'not the first coaster');
  state.rides.push({ kind: 'coaster', track: {}, opens: 0 });
  assert.notEqual(lessons.now(3)?.id, 'curl', 'not before the handles were shown');
  learnt.add('pull');
  const lesson = lessons.now(3);
  assert.equal(lesson?.id, 'curl');
  assert.equal(lesson.say, undefined, 'no words');
  // what the hand draws is read as a looping, so that doing as it does gives one
  const way = /** @type {any} */ (lesson.hand).way();
  assert.deepEqual(readSigns(way.map(([x, y]) => [x / 32, y / 32])).signs.map((one) => one.kind), ['loop']);
  learnt.add('curl');
  assert.notEqual(lessons.now(3)?.id, 'curl');
});
