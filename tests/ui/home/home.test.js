/** The start screen: what stands on it for each save, and what a tap asks of the game. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale } from '../../../src/i18n/index.js';
import { createHome } from '../../../src/ui/home/index.js';
import { installDom } from 'pips-engine/testing/fake-dom.js';

function setUp(state = {}) {
  const document = installDom();
  setLocale('en');
  const save = { islands: [false, false, false], last: 0, muted: false, soundChosen: true, updateReady: false, ...state };
  const calls = [];
  const note = (name) => (...args) => calls.push([name, ...args]);
  const home = createHome(document.body, {
    getState: () => save,
    onPlay: note('play'),
    onSettings: note('settings'),
    onLanguage: note('language'),
    onSound(muted) {
      calls.push(['sound', muted]);
      Object.assign(save, { muted, soundChosen: true });
    },
    onUpdate: note('update'),
    onSfx: note('sfx'),
    onLayer: () => () => {},
  });
  const all = () => [...document.body.walk()];
  const find = (key) => all().find((node) => node.getAttribute('data-key') === key) ?? null;
  const texts = (node) => [node, ...node.walk()].map((part) => part.textContent).filter(Boolean).join(' ');
  return { home, save, calls, document, find, texts, all };
}

test('the first visit: Play, three new islands with a face each, and no free island yet', () => {
  const ui = setUp();
  ui.home.open();
  assert.equal(ui.texts(ui.find('play')), 'Play Island 1');
  assert.equal(ui.document.activeElement, ui.find('play'));
  const faces = [1, 2, 3].map((n) => {
    const island = ui.find(`island-${n}`);
    assert.equal(island.getAttribute('aria-label'), `Island ${n}, new`);
    return [...island.walk()].find((node) => node.getAttribute('class')?.includes('home-face')).getAttribute('class');
  });
  assert.equal(new Set(faces).size, 3, 'each island has a face of its own');
  assert.equal(ui.find('free'), null);
  assert.equal(ui.find('update'), null);
});

test('later: Play opens the last island, which is marked, and its free island is beside it', () => {
  const ui = setUp({ islands: [false, true, false], free: [null, 'seen', null], last: 1 });
  ui.home.open();
  assert.equal(ui.texts(ui.find('play')), 'Play Island 2');
  assert.equal(ui.find('island-2').getAttribute('aria-current'), 'true');
  assert.equal(ui.find('island-1').getAttribute('aria-current'), null);
  assert.equal(ui.find('island-2').getAttribute('aria-label'), 'Island 2');
  ui.find('play').click();
  ui.find('free').click();
  ui.find('island-3').click();
  assert.deepEqual(ui.calls, [['play', 1, false], ['play', 1, true], ['play', 2, false]]);
});

test('the top row and Pip ask for what they are', () => {
  const ui = setUp({ updateReady: true });
  ui.home.open();
  for (const key of ['language', 'settings', 'pip', 'update']) ui.find(key).click();
  assert.deepEqual(ui.calls, [['language'], ['settings'], ['sfx', 'heart'], ['update']]);
});

test('the sound button asks first; a tap says yes, the next one switches off', () => {
  const ui = setUp({ muted: true, soundChosen: false });
  ui.home.open();
  assert.equal(ui.texts(ui.find('sound')), 'Sound on?');
  ui.find('sound').click();
  assert.deepEqual(ui.calls, [['sound', false], ['sfx', 'button']]);
  assert.equal(ui.find('sound').getAttribute('aria-pressed'), 'true');
  ui.find('sound').click();
  assert.deepEqual(ui.calls.at(-1), ['sound', true]);
  assert.equal(ui.find('sound').getAttribute('aria-pressed'), 'false');
});

test('a changed save shows after refresh, and only while the screen is up', () => {
  const ui = setUp();
  ui.home.refresh();
  assert.equal(ui.find('play'), null);
  ui.home.open();
  Object.assign(ui.save, { islands: [true, false, false], free: ['new', null, null] });
  ui.home.refresh();
  assert.ok(ui.find('free'));
});

test('the free island comes after the first evening, and says that it is new until it was visited', () => {
  const ui = setUp({ islands: [true, true, false], free: [null, 'seen', null] });
  ui.home.open();
  assert.equal(ui.find('free'), null, 'the first day of island 1 is not over');
  Object.assign(ui.save, { free: ['new', 'seen', null] });
  ui.home.refresh();
  assert.equal(ui.find('free').getAttribute('aria-label'), 'Free island, new');
  assert.equal(ui.texts(ui.find('free')), 'Free island New');
  Object.assign(ui.save, { last: 1 });
  ui.home.refresh();
  assert.equal(ui.texts(ui.find('free')), 'Free island');
});

test('a live park is seen through the screen, until the screen closes', () => {
  const ui = setUp({ islands: [true, false, false] });
  ui.home.open();
  const screen = ui.document.body.querySelector('.home');
  ui.home.live(true);
  assert.ok(ui.document.body.querySelector('.is-live'));
  assert.equal(screen.className, 'home is-live');
  ui.home.close();
  assert.equal(screen.className, 'home');
});

test('a painting that waits is called off by its own kind of number: a timer’s number is also some frame’s', () => {
  const ui = setUp();
  const calledOff = [];
  const frames = [];
  const timers = [];
  Object.assign(globalThis.window, {
    requestAnimationFrame: (run) => frames.push(run),
    cancelAnimationFrame: (id) => calledOff.push(`frame ${id}`),
    setTimeout: (run) => timers.push(run),
    clearTimeout: (id) => calledOff.push(`timer ${id}`),
  });
  ui.home.open();
  // The frame has come, and the painting waits for its timer: number 1 of the timers, not of the frames.
  frames[0]();
  calledOff.length = 0;
  ui.home.close();
  assert.deepEqual(calledOff.filter((one) => one !== 'frame 0'), ['timer 1']);
});
