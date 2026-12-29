/** The screens around a park, with screens that only note what they are asked. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMenus } from '../../src/app/menus.js';
import { today } from '../../src/shared/play-time.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function setUp(save = {}, onPlay = null) {
  installBrowser();
  const seen = { played: [], tired: 0, opened: [], forgot: 0, home: 0, closed: 0, crash: null, playing: false };
  let home = null;
  let settings = null;
  let data = {
    islands: [null, null, null], last: 0, muted: true, soundChosen: false, parental: {}, crashReports: false, ...save,
  };
  const state = {
    get save() { return data; },
    change: (patch) => { data = { ...data, ...patch }; },
    keep: (patch) => { data = { ...data, ...patch }; },
    store() {},
    replace: (next) => { data = next; },
  };
  const menus = createMenus(/** @type {any} */ ({
    root: null,
    back: { push: () => () => {} },
    reader: { speak() {}, canSpeak: () => false, hasVoice: () => false, onVoices() {} },
    install: {},
    state: () => state,
    onPlay: onPlay ?? ((island, free) => seen.played.push([island, free])),
    playing: () => seen.playing,
    onUpdate() {},
    onForget: () => { seen.forgot += 1; },
    sfx() {},
    screens: {
      createHome: (_root, callbacks) => {
        home = callbacks;
        return { open: () => { seen.home += 1; }, close: () => { seen.closed += 1; }, refresh() {} };
      },
      createSettings: (_root, callbacks) => {
        settings = callbacks;
        return { open: (name) => seen.opened.push(name), close() {} };
      },
      // The choice of a beginning picks the empty island at once; the cards have tests of their own.
      createBeginnings: (_root, callbacks) => ({ open: () => callbacks.onPick(null), close() {}, refresh() {} }),
      createPrompts: () => ({
        askGrownUp: (onPass) => onPass(),
        tired: () => { seen.tired += 1; },
        added() {},
        crash: (answers) => { seen.crash = answers; },
      }),
    },
  }));
  return { menus, seen, state, home: () => home, settings: () => settings };
}

test('Play without an answer about sound is a no, and it is asked once', () => {
  const { home, state, seen } = setUp();
  home().onPlay(1, false);
  assert.deepEqual([state.save.muted, state.save.soundChosen], [true, true]);
  assert.deepEqual(seen.played, [[1, false]]);
  assert.equal(seen.closed, 1);
});

test('the start screen is told which islands hold a park', () => {
  const { home } = setUp({ islands: [null, { park: 'p' }, null], last: 1 });
  assert.deepEqual(home().getState().islands, [false, true, false]);
  assert.equal(home().getState().last, 1);
});

test('a used-up day gives the card about resting instead of the park', () => {
  const playToday = { ...today({}, new Date()), seconds: 20 * 60 };
  const { home, seen } = setUp({ parental: { limitMin: 15 }, playToday, soundChosen: true });
  home().onPlay(0, false);
  assert.equal(seen.tired, 1);
  assert.deepEqual(seen.played, []);
});

test('back from a park with the time used up, the card says why; the start screen alone does not', () => {
  const { menus, home, seen, state } = setUp({ parental: { limitMin: 15 }, soundChosen: true });
  home().onPlay(0, false);
  menus.showHome();
  assert.equal(seen.tired, 0, 'there is still time');
  home().onPlay(0, false);
  state.keep({ playToday: { ...today({}, new Date()), seconds: 20 * 60 } });
  menus.showHome();
  assert.equal(seen.tired, 1);
  menus.showHome();
  assert.equal(seen.tired, 1, 'said once');
});

test('starting again in the settings stores the empty islands and tells the game', () => {
  const { settings, seen, state } = setUp({ islands: [{ park: 'p' }, null, null] });
  settings().onReset();
  assert.equal(seen.forgot, 1);
  assert.deepEqual(state.save.islands, [null, null, null]);
});

test('after a crash a grown-up is asked once, and a no is kept', () => {
  const { menus, seen, state } = setUp();
  menus.crashed();
  seen.crash.onNo();
  assert.equal(state.save.crashPromptDismissed, true);
  seen.crash = null;
  menus.showHome();
  assert.equal(seen.crash, null);
});

test('on the free island the balloon switch is its own, off until it is turned on', () => {
  const { settings, home, state, seen } = setUp({ soundChosen: true, balloons: true });
  assert.equal(settings().getSave().balloons, true);
  home().onPlay(0, true);
  seen.playing = true;
  assert.equal(settings().getSave().balloons, false);
  settings().onChange({ balloons: true });
  assert.deepEqual([state.save.freeBalloons, state.save.balloons], [true, true]);
  settings().onChange({ balloons: false });
  assert.deepEqual([state.save.freeBalloons, state.save.balloons], [false, true]);
  settings().onChange({ calm: true });
  assert.equal(state.save.calm, true);
});

test('a park that is on its way takes one tap, and going back before it is there keeps the start screen', async () => {
  const arrive = [];
  const { menus, home, seen } = setUp({ soundChosen: true }, () => new Promise((done) => arrive.push(done)));
  const rest = () => new Promise((done) => setImmediate(done));
  home().onPlay(0, false);
  home().onPlay(1, false);
  assert.equal(arrive.length, 1, 'the second tap does nothing');
  menus.showHome();
  arrive[0]();
  await rest();
  assert.equal(seen.closed, 0, 'the park that was given up closes nothing');
  home().onPlay(1, false);
  arrive[1]();
  await rest();
  assert.equal(seen.closed, 1);
});
