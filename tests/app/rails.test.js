/**
 * The little train under the finger, on the real park and its rules: what lies there as a ghost is what letting go
 * lays, a tap on a train gives its bells and the bin, and a bell pulls its stop. Only the picture is not there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { openSite } from './fake-site.js';
import { createSteps } from '../../src/app/building-lines.js';
import { createPark, newState } from '../../src/core/park/index.js';
import { readTrain, pointAt } from '../../src/core/train/index.js';

/** A round line on the grass, as a finger draws it, in tiles. */
const OVAL = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 59) * 6.2;
  return /** @type {[number, number]} */ ([32 + Math.cos(a) * 9, 45 + Math.sin(a) * 11]);
});

function open() {
  const browser = installBrowser();
  Object.assign(browser.window, { innerWidth: 375, innerHeight: 667 });
  const site = openSite();
  site.park = createPark(newState('free'));
  /** Pictures go by until nothing is being worked out any more. */
  const wait = () => {
    for (let i = 0; i < 4000 && browser.frames(); i++) browser.frame();
  };
  const trains = () => (site.park.state.trains ?? []).filter((train) => train.until === undefined);
  /** A finger draws this line; `lift` false keeps it down. */
  function draw(tiles, lift = true) {
    const points = tiles.map(([x, y]) => site.screen(x, y));
    const finger = site.glass.finger(1).down(...points[0]);
    for (const point of points.slice(1)) finger.move(...point);
    if (lift) finger.up(...points.at(-1));
    return finger;
  }
  site.building.tab('track');
  site.building.item('train');
  return { browser, site, wait, trains, draw };
}

test('a line lies there as rails while it is drawn, and letting go lays just those', () => {
  const { site, wait, trains, draw } = open();
  const finger = draw(OVAL, false);
  wait();
  const ghost = site.ghost?.train;
  assert.ok(ghost, 'rails lie under the finger');
  assert.ok(site.ghost.line.length > 10, 'and the line that drew them');
  assert.equal(trains().length, 0, 'nothing is laid yet');
  finger.up(...site.screen(...OVAL.at(-1)));
  wait();
  assert.equal(trains().length, 1);
  assert.deepEqual([trains()[0].way, trains()[0].stops], [ghost.way, ghost.stops]);
  assert.equal(site.ghost, null);
  assert.deepEqual(site.said, []);
});

test('a line that is too short says so, and nothing is laid', () => {
  const { site, wait, trains, draw } = open();
  draw([[32, 45], [32.6, 45], [33.2, 45]]);
  wait();
  assert.equal(trains().length, 0);
  assert.deepEqual(site.said.map((said) => said.line), ['too-short']);
});

test('a second stroke right after the first does not lose the first', () => {
  const { site, wait, trains, draw } = open();
  draw(OVAL);
  draw(Array.from({ length: 19 }, (_, i) => [46.5, 36 + i + 0.5]));
  wait();
  assert.equal(trains().length, 2, JSON.stringify(site.said));
});

test('a tap on a train gives a bell for each stop and the bin; the bin takes it away and undo brings it back', () => {
  const { browser, site, wait, trains, draw } = open();
  draw(OVAL);
  wait();
  const [train] = trains();
  site.hit = { kind: 'train', n: train.id };
  site.tap(...site.screen(...OVAL[0]));
  const bells = train.stops.map((_, n) => browser.find(`bell-${n}`));
  assert.ok(bells.every(Boolean), 'a bell at each stop');
  assert.equal(bells.length, train.stops.length);
  assert.ok(site.marks.shown.bin, 'and the bin');
  site.marks.shown.bin.onRemove();
  assert.equal(trains().length, 0);
  assert.equal(browser.find('bell-0'), null, 'the bells are gone with it');
  site.building.undo();
  assert.equal(trains().length, 1);
});

test('a tap on the rails, beside the train, opens it too and draws nothing', () => {
  const { browser, site, wait, trains, draw } = open();
  draw(OVAL);
  wait();
  const [train] = trains();
  const rails = readTrain(train, site.park.state.paths);
  // Half way between two stops: no train and no platform there, only rails.
  const at = pointAt(rails.line, (rails.stops[0].s + rails.stops[1].s) / 2, { x: 0, y: 0 });
  site.tap(...site.screen(at.x, at.y));
  wait();
  assert.ok(browser.find('bell-0'), 'the train is open');
  assert.equal(trains().length, 1);
  assert.deepEqual(site.said, [], 'and nobody is told to make the line longer');
});

test('a bell that was chosen goes to the tap on the rails, and a tap elsewhere puts the train away', () => {
  const { browser, site, wait, trains, draw } = open();
  draw(OVAL);
  wait();
  const [train] = trains();
  const rails = readTrain(train, site.park.state.paths);
  site.hit = { kind: 'train', n: train.id };
  site.tap(...site.screen(...OVAL[0]));
  site.hit = null;
  browser.find('bell-0').dispatch('click', { detail: 0 });
  assert.equal(browser.find('bell-0').getAttribute('aria-pressed'), 'true');
  const to = pointAt(rails.line, rails.stops[0].s + 6, { x: 0, y: 0 });
  site.tap(...site.screen(to.x, to.y));
  assert.notDeepEqual(trains()[0].stops, train.stops, 'the stop moved');
  assert.ok(browser.find('bell-0'), 'the train stays open');
  site.tap(...site.screen(24, 40));
  assert.equal(browser.find('bell-0'), null);
  assert.equal(site.marks.shown.bin, null);
});

test('a bell is pulled along the rails: the ghost follows, and letting go moves the stop there', () => {
  const { browser, site, wait, trains, draw } = open();
  draw(OVAL);
  wait();
  const [train] = trains();
  const rails = readTrain(train, site.park.state.paths);
  site.hit = { kind: 'train', n: train.id };
  site.tap(...site.screen(...OVAL[0]));
  const bell = browser.find('bell-0');
  const to = pointAt(rails.line, rails.stops[0].s + 6, { x: 0, y: 0 });
  const [x, y] = site.screen(to.x, to.y);
  const at = (clientX, clientY) => ({ pointerId: 7, clientX, clientY, preventDefault() {} });
  bell.dispatch('pointerdown', at(10, 10));
  bell.dispatch('pointermove', at(x, y));
  wait();
  const ghost = site.ghost?.train;
  assert.ok(ghost, 'where the stop would be');
  assert.deepEqual(trains()[0].stops, train.stops);
  bell.dispatch('pointerup', at(x, y));
  wait();
  assert.deepEqual(trains()[0].stops, ghost.stops);
});

test('the rails are worked out a slice in each picture, and the newest line comes after the one before', () => {
  let time = 0;
  const frames = [];
  const told = [];
  const park = {
    *trying(what) {
      for (let i = 0; i < 9; i++) {
        time += 1;
        yield;
      }
      return { ok: true, what };
    },
  };
  const steps = createSteps(/** @type {any} */ ({ park }), { frame: (call) => frames.push(call), now: () => time });
  const tell = (answer) => told.push(answer.what);
  steps.want('a', tell);
  steps.want('b', tell);
  steps.want('c', tell);
  let pictures = 0;
  while (frames.length) {
    const before = time;
    frames.shift()();
    assert.ok(time - before <= 4, 'no picture loses more than its slice');
    pictures += 1;
  }
  assert.deepEqual(told, ['a', 'c']);
  assert.ok(pictures >= 4);
});

/** A small round line that has no room where it is drawn, while another just beside it has. */
const TIGHT = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 39) * 6.2;
  return /** @type {[number, number]} */ ([20 + Math.cos(a) * 3, 20 + Math.sin(a) * 3]);
});

test('a line without room offers one that fits, and a tap on the offer lays just that', () => {
  const { browser, site, wait, trains, draw } = open();
  const asked = [];
  site.desk.camera.centre = (x, y) => asked.push([x, y]);
  draw(TIGHT);
  wait();
  assert.equal(trains().length, 0);
  assert.deepEqual(site.said.map((said) => said.line), ['train-offer'], 'Pip speaks of the offer, not of the wall');
  const ghost = site.ghost?.train;
  assert.ok(ghost, 'the other rails lie there');
  const button = browser.find('rail-offer');
  assert.ok(button, 'with a button');
  assert.ok(asked.length, 'and the view goes to all of it');
  button.dispatch('click', { detail: 1 });
  wait();
  assert.equal(trains().length, 1);
  assert.deepEqual([trains()[0].way, trains()[0].stops], [ghost.way, ghost.stops]);
  assert.equal(browser.find('rail-offer'), null);
});

test('an offer that is not taken goes with the next stroke', () => {
  const { browser, site, wait, trains, draw } = open();
  draw(TIGHT);
  wait();
  assert.ok(browser.find('rail-offer'));
  draw(OVAL);
  assert.equal(browser.find('rail-offer'), null);
  wait();
  assert.equal(trains().length, 1);
  assert.equal(site.ghost, null);
});

test('a train that was just laid is shown off: the strip closes, it does its lap, and the sun waits for it', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { browser, site, wait, draw } = open();
  Object.assign(browser.window, { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout });
  const laps = [];
  const strips = [];
  site.desk.view.lap = (id) => (laps.push(id), 8);
  site.desk.ui.strip = (tab) => strips.push(tab);
  const asked = [];
  site.desk.camera.centre = (x, y) => asked.push([x, y]);
  site.sun.running = true;
  draw(OVAL);
  wait();
  assert.equal(laps.length, 1);
  assert.equal(strips.at(-1), null, 'the strip is closed');
  assert.ok(asked.length, 'the view goes to the railway');
  assert.equal(site.sun.running, false, 'the sun stands for the lap');
  t.mock.timers.tick(700);
  assert.ok(site.sounds.includes('train-whistle'));
  t.mock.timers.tick(8000);
  assert.equal(site.sun.running, true, 'and goes on after it');
});
