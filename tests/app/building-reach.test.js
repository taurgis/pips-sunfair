/** What lights up on the paths while something that helps is in the hand or chosen: on the real park and its rules. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createReachLight } from '../../src/app/building-reach.js';
import { openSite } from './fake-site.js';
import { createPark, newState } from '../../src/core/park/index.js';

const count = (list) => (list ? list.filter((value) => value === 1).length : 0);
const TOILET = { do: 'thing', kind: 'toilet', x: 30, y: 44 };

function site() {
  const park = createPark({ ...newState(), day: 8, open: ['meadow', 'garden'] });
  park.ask({ do: 'ride', kind: 'carousel', x: 27, y: 52 }, 0);
  const shown = [];
  const desk = { park, t: 300, seen: 300, plan: /** @type {any} */ ({ troubles: [] }), view: { reach: (what) => shown.push(what) } };
  const light = createReachLight(/** @type {any} */ (desk));
  const put = (what) => park.ask(what, Math.floor(desk.t)).made[0];
  /** The bin in the hand, over a place or over none. */
  const over = (what) => {
    const can = what && park.can(what);
    light.step({ kind: 'bin', hand: true, ...(can ? { stands: can.stands, ways: can.ways } : {}) });
    return shown.at(-1);
  };
  return { park, desk, light, shown, put, over };
}

test('nothing lights up for what reaches nothing, and it goes when the hand is empty', () => {
  const { light, shown, over } = site();
  light.step({ kind: 'tulip', hand: true });
  light.step({ kind: 'carousel', id: 1, hand: false });
  assert.equal(shown.length, 0);
  assert.equal(over(null).need, 'paper');
  light.step({ kind: null, hand: false });
  light.step({ kind: null, hand: false });
  assert.deepEqual(shown.slice(1), [null], 'said once');
});

test('it is made again only when something changed', () => {
  const { shown, over } = site();
  const what = { do: 'thing', kind: 'bin', x: 30, y: 44 };
  over(what);
  over(what);
  over({ ...what });
  assert.equal(shown.length, 1);
  over({ ...what, x: 36, y: 40 });
  assert.equal(shown.length, 2);
});

test('what a new one adds glows once: it is what was not reached before', () => {
  const { put, over, park } = site();
  put({ do: 'thing', kind: 'bin', x: 30, y: 44 });
  const first = over(null);
  assert.equal(first.fresh, null, 'what stood there before does not glow');
  const lit = over({ do: 'thing', kind: 'bin', x: 36, y: 40 });
  assert.ok(count(lit.gives) > 0);
  put({ do: 'thing', kind: 'bin', x: 36, y: 40 });
  const after = over(null);
  assert.equal(count(after.fresh), lit.gives.filter((value, i) => value === 1 && lit.have[i] !== 1).length);
  park.undo();
  assert.equal(over(null).fresh, null, 'nothing glows when it goes');
  assert.equal(count(over(null).have), count(first.have));
});

test('in the hand it does not count for where it stood, and chosen it does', () => {
  const { put, light, shown } = site();
  const id = put(TOILET);
  light.step({ kind: 'toilet', id, hand: false });
  const chosen = shown.at(-1);
  assert.ok(count(chosen.have) > 0);
  assert.deepEqual(chosen.gives, chosen.have);
  light.step({ kind: 'toilet', id, hand: true });
  assert.equal(count(shown.at(-1).have), 0);
  assert.deepEqual(shown.at(-1).gives, chosen.gives, 'where it was picked up it would come again');
});

test('places where it was missed: only what the child has seen, until something that came later reaches them', () => {
  const { desk, light, shown, put } = site();
  const tile = 48 * 64 + 31;
  const far = 40 * 64 + 60;
  desk.plan = { troubles: [
    { need: 'toilet', tick: 100, tile, visitor: 1 }, { need: 'toilet', tick: 120, tile: tile + 1, visitor: 2 },
    { need: 'hungry', tick: 130, tile, visitor: 3 }, { need: 'toilet', tick: 200, tile: far, visitor: 4 },
    { need: 'toilet', tick: 700, tile: far - 640, visitor: 5 },
  ] };
  const spots = (more = {}) => {
    light.step({ kind: 'toilet', hand: true, ...more });
    return shown.at(-1).spots.map(({ x, y, held }) => [Math.floor(y) * 64 + Math.floor(x), held]);
  };
  assert.deepEqual(spots(), [[tile, false], [far, false]], 'two beside each other are one');
  const { stands, ways } = /** @type {any} */ (desk.park.can(TOILET));
  assert.deepEqual(spots({ stands, ways })[0], [tile, true], 'it would reach this one');
  put(TOILET);
  assert.deepEqual(spots(), [[far, false]], 'mended');
  desk.plan = { troubles: [{ need: 'toilet', tick: 290, tile, visitor: 1 }, { need: 'toilet', tick: 300, tile, visitor: 1 }] };
  assert.deepEqual(spots(), [], 'it came at 300');
  desk.plan = { troubles: [{ need: 'toilet', tick: 310, tile, visitor: 1 }] };
  desk.seen = 320;
  assert.deepEqual(spots(), [[tile, false]], 'one is near and still too busy: another one helps');
});

test('a bin in the hand lights up what it would reach, a push of the park puts that out, and what was put down glows', () => {
  const site = openSite();
  const frame = () => { site.building.tidy(1 / 60); return site.reach; };
  site.building.tab('green');
  site.building.item('tulip');
  assert.equal(frame(), null, 'a tulip reaches nothing');
  site.building.item('bin');
  assert.deepEqual([frame().need, frame().gives], ['paper', null]);
  const finger = site.glass.finger(1).down(...site.screen(30, 50));
  assert.ok(frame().gives.includes(1));
  finger.move(...site.screen(38, 50));
  assert.equal(frame().gives, null);
  finger.up(...site.screen(38, 50));
  site.tap(...site.screen(30, 50));
  assert.ok(frame().fresh.includes(1));
  site.building.close();
  assert.equal(frame(), null);
});
