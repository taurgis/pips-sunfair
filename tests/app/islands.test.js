/**
 * The islands and the save (package FR): a child's park is never lost, the two islands of a child never change one
 * another, the free island opens after the first evening and has everything, and a save of the first children is
 * still read as it was written.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createIslands, freeOpen } from '../../src/app/islands.js';
import { createState } from '../../src/app/state.js';
import { createPark, newState, packPark, readPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { importSave, loadStore, saveStore } from '../../src/platform/store.js';
import { root } from '../helpers/files.mjs';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { openGame } from './fake-game.js';

/** A tab with this stored before it opened. */
function openTab(islands, browser = installBrowser()) {
  if (islands) saveStore({ ...loadStore(), islands });
  const parts = { audio: { setMix() {}, setMuted() {} }, painter: { setQuality() {} } };
  const state = createState(parts, { onApplied() {}, onCrash() {} });
  return { browser, state, islands: createIslands(() => state) };
}

const stored = (n = 0) => loadStore().islands[n];
const home = (more = {}) => packPark({ ...newState('home'), ...more });
/** As a newer version might write it: an area that this one does not know. */
const fromLater = (day, island = 'home') => packPark({ ...newState(island), day, open: ['meadow', 'moon'] });
const island = (more) => ({ park: home(), yesterday: null, free: null, album: [], help: {}, guests: {}, face: 0, ...more });
const tree = (park, x = 30, y = 50) => park.ask({ do: 'thing', kind: 'tree', x, y }, 0);

test('a park that cannot be read is put by, not written over, and the one of that morning stands in', () => {
  const later = fromLater(12);
  const { islands } = openTab([island({ park: later, yesterday: home({ day: 11 }) }), null, null]);
  const park = islands.load(0, false);
  assert.equal(park.state.day, 11);
  tree(park);
  islands.keep(0, false, park);
  assert.equal(stored().unread, later);
  assert.equal(readPark(stored().park).things.length, 1);

  // Many mornings on, it is still there: the morning's copy never goes over it.
  for (let day = 0; day < 3; day++) {
    park.morning('plain');
    islands.keep(0, false, park, { yesterday: packPark(park.state) });
  }
  assert.equal(stored().unread, later);
});

test('a free island that cannot be read is put by too, and a new one stands in', () => {
  const later = fromLater(5, 'free');
  const { islands } = openTab([island({ free: later }), null, null]);
  const park = islands.load(0, true);
  assert.equal(park.state.island, 'free');
  islands.keep(0, true, park);
  assert.equal(stored().freeUnread, later);
  assert.equal(readPark(stored().free).island, 'free');
});

test('a park that waited comes back by itself once it can be read, and what stood in is kept', () => {
  const real = home({ day: 30 });
  const standIn = home({ day: 2 });
  const { islands } = openTab([island({ park: standIn, unread: real }), null, null]);
  const park = islands.load(0, false);
  assert.equal(park.state.day, 30);
  islands.keep(0, false, park);
  assert.equal(stored().park, real);
  assert.equal(stored().spare, standIn);
  assert.equal(stored().unread, undefined);
  // And it stays: nothing goes back and forth.
  assert.equal(islands.load(0, false).state.day, 30);
});

test('with no room left to put a park by, the island is not saved and the text stays where it is', () => {
  const [first, second, third] = [fromLater(1), fromLater(2), fromLater(3)];
  const { islands } = openTab([island({ park: third, unread: first, spare: second, yesterday: home({ day: 7 }) }), null, null]);
  const park = islands.load(0, false);
  assert.equal(park.state.day, 7);
  islands.keep(0, false, park, { face: 3 });
  assert.equal(stored().park, third);
  assert.equal(stored().unread, first);
  assert.equal(stored().spare, second);
  assert.equal(stored().face, 3, 'the rest of the island is saved as ever');
});

test('a park that another tab saved and this one cannot read is put by as well', () => {
  const { browser, state, islands } = openTab([island({}), null, null]);
  const park = islands.load(0, false);
  const later = fromLater(40);
  // The other tab: a newer version of the game.
  saveStore({ ...loadStore(), islands: [island({ park: later }), null, null] });
  tree(park);
  islands.keep(0, false, park);
  assert.equal(stored().unread, later);
  assert.equal(state.save.islands[0].unread, later);
  browser.window.dispatch('storage', { key: 'pip-sunfair.v1' });
  assert.equal(stored().unread, later);
});

test('the save keeps what is put by, whatever else is wrong with the island', () => {
  const kept = sanitize({ islands: [{ park: 'p', unread: 'a', spare: 'b', freeUnread: 'c', freeSpare: 'd' }] }).islands[0];
  assert.deepEqual([kept.unread, kept.spare, kept.freeUnread, kept.freeSpare], ['a', 'b', 'c', 'd']);
  const bad = sanitize({ islands: [{ park: 'p', unread: null, spare: 7 }] }).islands[0];
  assert.equal('unread' in bad || 'spare' in bad, false);
});

test('neither island ever changes the other', async () => {
  const park = openGame();
  await park.open();
  await park.putRide();
  park.game.close();
  const own = () => [stored().park, stored().yesterday, stored().sun];
  const before = own();

  await park.open(0, true);
  await park.putRide(33, 45);
  park.hooks.ui.onSun(600, 'start');
  park.hooks.ui.onSun(600, 'end');
  park.game.close();
  assert.deepEqual(own(), before, 'the free island leaves the own island as it was');
  const free = stored().free;
  assert.equal(readPark(free).rides.length, 2, 'the elephant and the ride that was put down');

  await park.open();
  await park.putRide(40, 48);
  park.game.close();
  assert.equal(stored().free, free, 'the own island leaves the free one as it was');
  assert.equal(stored().freeSun, 600);
});

test('the start screen keeps the picture of the own park: the free island never takes its place', async () => {
  const left = [];
  const park = openGame({ onParkLeft: (n) => left.push(n) });
  await park.open(0, true);
  park.game.close();
  assert.deepEqual(left, []);
  await park.open(0);
  park.game.close();
  assert.deepEqual(left, [0]);
});

test('on the free island no evening promises a new area: the clouds over later ones stay', async () => {
  const park = openGame();
  await park.open(0, true);
  await park.putRide(33, 45);
  park.hooks.ui.onSun(1200, 'start');
  park.hooks.ui.onSun(1200, 'end');
  // The view glides to the lit park first.
  park.run(2);
  const [card] = park.last('ui', 'evening');
  assert.equal(card.next, null);
  assert.equal(card.opens, null);
});

test('on the free island Pip speaks of a balloon only when its balloons are on', async () => {
  const park = openGame();
  await park.open(0, true);
  await park.putRide(33, 45);
  park.hooks.ui.onSun(900, 'end');
  const balloonSaid = () => park.calls.ui.some((call) => call[0] === 'say' && call[1]?.key === 'coach.balloon');
  park.hooks.ui.onHelp();
  assert.ok(!balloonSaid(), 'they are off at first');
  assert.equal(park.game.peek().t, 900);
  park.state.change({ freeBalloons: true });
  park.hooks.ui.onHelp();
  assert.ok(balloonSaid());
});

test('the free island opens after the first evening, and stays open', () => {
  assert.equal(freeOpen(null), null);
  assert.equal(freeOpen(island({})), null, 'a first morning');
  assert.equal(freeOpen(island({ park: home({ hearts: 12 }) })), 'new', 'the first evening was reached');
  assert.equal(freeOpen(island({ park: home({ day: 2 }) })), 'new');
  assert.equal(freeOpen(island({ yesterday: home() })), 'new');
  assert.equal(freeOpen(island({ park: fromLater(9) })), 'new', 'a park from a newer game is no first park');
  assert.equal(freeOpen(island({ free: packPark(newState('free')) })), 'seen', 'one that was visited');
});

test('a free island made before a ride or an area came gets them, and keeps what was built', () => {
  const old = createPark(newState('free'));
  tree(old);
  const before = { ...old.state, open: ['meadow'], known: ['carousel'], rides: [] };
  const { islands } = openTab([island({ free: packPark(before) }), null, null]);
  const { state } = islands.load(0, true);
  assert.deepEqual(state.open, ['meadow', 'garden']);
  assert.deepEqual(state.rides.map((ride) => ride.kind), ['elephant']);
  assert.ok(state.known.includes('moonflower') && state.known.includes('coaster'));
  assert.equal(state.things.length, 1);
  assert.equal(state.cart, 0);
});

/*
 * `saves/first-parks.json` is what the grown-ups corner gave for a save of the first version that children played:
 * two islands of a brother and a sister, a park of day nine with a train, a full free island and a photo. It may
 * never be written again: when this fails, parks of children have become unreadable.
 */
test('a save of the first children is read as it was written', () => {
  installBrowser();
  const { status, save } = importSave(readFileSync(join(root, 'tests/app/saves/first-parks.json'), 'utf8').trim());
  assert.equal(status, 'ok');
  const [one, two, three] = save.islands;
  const counts = (text) => {
    const park = readPark(text);
    return park && [park.island, park.day, park.rides.length, park.things.length, park.trains?.length ?? 0];
  };
  assert.deepEqual(counts(one.park), ['home', 9, 4, 6, 1]);
  assert.deepEqual(counts(one.yesterday), ['home', 9, 4, 6, 1]);
  assert.deepEqual(counts(one.free), ['free', 1, 33, 234, 3]);
  assert.deepEqual(counts(one.album[0].park), ['home', 9, 4, 6, 1]);
  assert.deepEqual(counts(two.park), ['home', 1, 1, 0, 0]);
  assert.equal(three, null);
  assert.deepEqual([one.sun, one.freeSun, one.help.sun, save.freeBalloons], [600, 700, 9, true]);
});
