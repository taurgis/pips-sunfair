/**
 * A park on a screen that is not there: the real parts of the game on the stubs, with a painter, a picture,
 * a sound and two screens that only write down what they were asked. Tiles and screen pixels are the same here.
 */
import { createGame } from '../../src/app/game.js';
import { createState } from '../../src/app/state.js';
import { planDay } from '../../src/core/day/index.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** An object that writes down every call and answers with what `answers` says. */
function recorder(calls, answers = {}) {
  return new Proxy(answers, {
    get(target, name) {
      if (name in target) return target[name];
      if (name === 'then') return undefined;
      return (...args) => {
        calls.push([String(name), ...args]);
      };
    },
  });
}

/** Let the promises that are waiting run. */
export const settle = () => new Promise((resolve) => {
  setImmediate(resolve);
});

export function openGame({ screenWidth = 375, rest = null, readAloud = null, onParkLeft = undefined } = {}) {
  const browser = installBrowser();
  Object.assign(browser.window, { innerWidth: screenWidth, innerHeight: 667 });
  const calls = { ui: [], view: [], audio: [], fingers: [], album: [] };
  const hooks = {};
  const questions = [];
  const spoken = [];
  /** What was put on the play screen beside its own parts: Pip's hand among them. */
  const drawn = [];
  let home = 0;

  const painter = { toTile: (sx, sy) => [sx, sy], toScreen: (x, y) => [x, y], load: async () => {}, setQuality() {} };
  const view = recorder(calls.view, {
    setPark: async (park) => { calls.view.push(['setPark', park]); },
    picture: async () => new Blob(['picture']),
    hit: (sx) => (sx < 0 ? { kind: 'visitor', n: 3 } : { kind: 'ground' }),
    spotOf: () => [20, 30],
  });
  const audio = recorder(calls.audio, { pipSay: (words) => calls.audio.push(['pipSay', words]) });
  /** Answers at once, or when `later` is on, when the test says so. */
  const dayMaker = {
    later: false,
    ask(input, from) {
      return new Promise((resolve, reject) => {
        const answer = () => {
          const maker = planDay(input);
          maker.end();
          resolve(maker.result());
        };
        questions.push({ input, from, answer, fail: reject });
        if (!dayMaker.later) answer();
      });
    },
  };
  const canvas = browser.document.createElement('canvas');
  const screens = {
    createPlayUi: (_root, callbacks) => {
      hooks.ui = callbacks;
      return recorder(calls.ui, { root: { hidden: false, append: (...nodes) => drawn.push(...nodes) } });
    },
    createAlbum: (_root, callbacks) => {
      hooks.album = callbacks;
      return recorder(calls.album);
    },
    createFingers: (_canvas, callbacks) => {
      hooks.fingers = callbacks;
      return recorder(calls.fingers);
    },
  };
  const state = createState({ audio: { setMix() {}, setMuted() {} }, painter }, { onApplied() {}, onCrash() {} });
  if (readAloud !== null) state.change({ readAloud });
  const game = createGame({
    root: browser.document.body, canvas, painter, view, audio, dayMaker,
    state: () => state,
    onLayer: () => () => {},
    onReadAloud: (words) => spoken.push(words),
    onHome: () => { home += 1; },
    onSettings() {},
    playTime: { add: () => false, done: () => rest },
    onParkLeft,
    screens,
  });

  return {
    browser, canvas, game, state, dayMaker, questions, spoken, calls, hooks, drawn,
    get home() { return home; },
    /** The arguments of the last call of `name` on this part, or null. */
    last(part, name) {
      const found = calls[part].findLast((call) => call[0] === name);
      return found ? found.slice(1) : null;
    },
    /** The sounds asked for, by name. */
    sounds: () => calls.audio.filter((call) => call[0] === 'sfx').map((call) => call[1]),
    async open(n = 0, free = false) {
      game.open(n, free);
      await settle();
    },
    /** Choose the first ride of the strip and let go where it shows green, as near to this tile as that is. */
    async putRide(x = 29, y = 44.5) {
      hooks.ui.onTab('rides');
      const [, items] = calls.ui.findLast((call) => call[0] === 'strip').slice(1);
      hooks.ui.onItem(items[0].kind);
      hooks.fingers.onPlace(...this.green(items[0].kind, x, y));
      await settle();
    },
    /** Where a child lets go of a ride after sliding until it shows green, as near to this tile as that is. */
    green(kind, x, y) {
      const [{ can }] = this.last('view', 'setPark');
      const { lot } = can({ do: 'ride', kind, x, y });
      // Nowhere near: it lets go where it is, and it stays red.
      return lot ? [lot.x + lot.w / 2, lot.y + lot.h / 2] : [x, y];
    },
    /** Frames of a tenth of a second. */
    run(seconds) {
      for (let i = 0; i < seconds * 10; i++) game.update(0.1);
    },
  };
}
