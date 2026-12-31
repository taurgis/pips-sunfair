/**
 * The room that the park gets (docs/screen.md): how much of the screen the buttons take, that each of them answers
 * over at least 52 px, that no balloon lies under one, and how many taps a tulip is.
 *
 * Its name sorts last on purpose: GitHub's three runners get the files in turn, so a new name in the middle moves every
 * file after it, and slow ones then meet on one runner and miss their time limits.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';
import WORDS from '../../src/ui/play/coach-words.js';

const KEY = 'pip-sunfair.v1';
/** Share of the screen under buttons, at most: at rest and with the green row open. */
const SIZES = [{ width: 1024, height: 768, port: 4197, rest: 7, green: 17 }, { width: 375, height: 667, port: 4198, rest: 12, green: 20 }];
/** What of the play screen is drawn over the park and takes a finger. Pip's words go by themselves. */
const OVER = ['.play-home', '.play-run', '.play-arc', '.play-side .btn', '.play-sack', '.play-build', '.play-tray', '.play-close-tray', '.play-held',
  '.play-drop', '.play-pip', '.play-undo:not(.play-undo--rest)', '.play-redo', '.ride-here'];

/** Day nine, with something to do. */
function save() {
  const state = newState();
  Object.assign(state, { day: 9, cart: 3 });
  const park = createPark(state);
  assert.ok(park.ask({ do: 'ride', kind: 'carousel', x: 27, y: 45 }, 0).ok);
  return exportSave(sanitize({ locale: 'en', quality: 'low', islands: [{ park: packPark(park.state) }] }));
}

/** The share of the screen under what is there to be seen of these, in percent. Runs in the page. */
function covered(names) {
  const boxes = names.flatMap((name) => [...document.querySelectorAll(name)]).map((node) => node.getBoundingClientRect())
    .filter((box) => box.width && box.height);
  let under = 0;
  let all = 0;
  for (let x = 2; x < innerWidth; x += 4) {
    for (let y = 2; y < innerHeight; y += 4) {
      all++;
      if (boxes.some((box) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom)) under++;
    }
  }
  return (100 * under) / all;
}

/** The buttons that answer over less than `least` px: asked at the middle of each side of that square. Runs in the page. */
function small([names, least]) {
  const found = [];
  for (const node of names.flatMap((name) => [...document.querySelectorAll(name)])) {
    const button = node.closest('button');
    const box = button?.getBoundingClientRect();
    // A card that a row has only half in sight shows that the row goes on.
    const row = node.closest('.play-items')?.getBoundingClientRect() ?? { left: 0, right: innerWidth };
    if (!box?.width || box.left < row.left - 1 || box.right > row.right + 1) continue;
    const [cx, cy, half] = [box.left + box.width / 2, box.top + box.height / 2, least / 2 - 1];
    const missed = [[cx - half, cy], [cx + half, cy], [cx, cy - half], [cx, cy + half]].some(([x, y]) => (
      x > 0 && y > 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y)?.closest('button') !== button));
    if (missed) found.push(`${button.dataset.key} ${Math.round(box.width)}x${Math.round(box.height)}`);
  }
  return found;
}

/** Balloons that lie under a button. Runs in the page. */
function hidden(names) {
  const buttons = names.flatMap((name) => [...document.querySelectorAll(name)]).map((node) => node.getBoundingClientRect()).filter((box) => box.width);
  return [...document.querySelectorAll('.play-balloon')].map((node) => node.getBoundingClientRect())
    .filter((one) => one.width && buttons.some((box) => one.left < box.right && one.right > box.left && one.top < box.bottom && one.bottom > box.top))
    .length;
}

for (const { width, height, port, rest, green } of SIZES) {
  test(`the park has its room at ${width}x${height}`, { timeout: 600_000 }, async () => {
    const server = await preview({ preview: { port, strictPort: false } });
    const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
    try {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, locale: 'en-GB' });
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      await page.addInitScript(([key, text]) => {
        window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
        if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, text);
      }, [KEY, save()]);
      await page.goto(server.resolvedUrls.local[0]);
      /* The other browser tests run beside this one: a busy machine takes long over the first day. */
      await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 120_000 });
      await page.tap('[data-key="play"]');
      await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 120_000 });
      // Pip's words leave by themselves.
      await page.waitForFunction(() => !document.querySelector('.play-say')?.getBoundingClientRect().width, undefined, { timeout: 60_000 });

      const atRest = await page.evaluate(covered, OVER);
      assert.ok(atRest <= rest, `${atRest.toFixed(1)}% of the screen is buttons at rest`);
      assert.deepEqual(await page.evaluate(small, [OVER.filter((name) => name !== '.play-drop'), 52]), []);
      assert.equal(await page.evaluate(hidden, OVER), 0, 'no balloon lies under a button');

      // The carousel, chosen: its card is there, every button of it is large enough and none lies over the carousel.
      const carousel = () => page.evaluate(() => window['__peek']().screenOf(28.5, 46.5));
      const ABOUT = ['.play-about .about-more', '.play-about .play-close'];
      await page.touchscreen.tap(...await carousel());
      await page.waitForSelector('.play-about', { timeout: 5_000 });
      await page.waitForFunction(() => document.querySelector('.mark-tools')?.getBoundingClientRect().width);
      assert.deepEqual(await page.evaluate(small, [ABOUT, 52]), []);
      const over = await carousel();
      assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, over), 'CANVAS', 'the carousel is in sight');
      assert.equal(await page.evaluate(hidden, ['.play-about']), 0, 'no balloon lies under the card');
      await page.tap('.play-about .about-more');
      await page.waitForSelector('.play-about--open .about-tile');
      assert.deepEqual(await page.evaluate(small, [ABOUT, 52]), []);
      await page.tap('.play-about .play-close');
      await page.waitForSelector('.play-about', { state: 'hidden' });
      await page.waitForSelector('.mark-tools', { state: 'hidden' });
      // Build comes back near the cross that the finger was just on: a quick second tap there would be dropped.
      await page.waitForTimeout(500);

      // A tulip the first time: Build, Green, Tulips and the grass.
      const grass = () => page.evaluate(() => window['__peek']().screenOf(34.5, 50.5));
      const tulips = () => page.evaluate(() => window['__peek']().things);
      await page.tap('[data-key="build"]');
      await page.tap('[data-key="tab-green"]');
      await page.waitForSelector('[data-key="item-tulip"]');
      const open = await page.evaluate(covered, OVER);
      assert.ok(open <= green, `${open.toFixed(1)}% with the green row open`);
      assert.deepEqual(await page.evaluate(small, [['.play-tray .btn', '.play-close-tray'], 52]), []);
      const before = await tulips();
      await page.tap('[data-key="item-tulip"]');
      assert.deepEqual(await page.evaluate(small, [['.play-held'], 52]), []);
      assert.deepEqual(await page.evaluate(small, [['.play-drop'], 44]), []);
      await page.touchscreen.tap(...await grass());
      await page.waitForFunction((n) => window['__peek']().things > n, before);
      // The tulip stays in the hand, for more of them. Let go: the next time Build opens at Green, three taps.
      await page.tap('.play-drop');
      await page.tap('[data-key="build"]');
      await page.waitForSelector('[data-key="item-tulip"]', { timeout: 5_000 });
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await new Promise((done) => server.httpServer.close(() => done(undefined)));
    }
  });
}

/**
 * A device with a voice for this language, so that the button that reads is there: a test browser has none, and then the
 * game offers none. Runs in the page, before the game.
 */
function standInVoice(lang) {
  const synth = { getVoices: () => [{ name: 'Stand-in', lang, localService: true }], speak() {}, cancel() {}, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
}

/** The widths of the phones of docs/plan.md, and one between. */
const PHONES = [[320, 568], [375, 667], [390, 844], [430, 932]];

/** What of day one on a phone is not as it should be, with the row of rides open. Runs in the page. */
function crowded() {
  const found = [];
  const box = (name) => {
    const node = document.querySelector(name);
    const one = node && !node.closest('[hidden]') && !node.classList.contains('play-undo--rest') ? node.getBoundingClientRect() : null;
    return one?.width ? one : null;
  };
  const row = box('.play-items');
  // The card that wiggles is drawn larger for a moment: where it stands is asked of the layout.
  const list = /** @type {HTMLElement} */ (document.querySelector('.play-items'));
  if (row && list.scrollWidth > list.clientWidth + 1) found.push('not every card is whole');
  if (row && Math.abs(box('.play-tray').right - row.right) > 8) found.push('a strip of the tray is empty');
  const meet = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  for (const turn of ['.play-undo', '.play-redo']) {
    for (const other of ['.play-say', '.play-read', '.play-close-tray', '.play-tray']) {
      if (meet(box(turn), box(other))) found.push(`${turn} lies on ${other}`);
    }
  }
  if (meet(box('.play-close-tray'), box('.play-say'))) found.push('the words lie on the cross');
  return found;
}

/**
 * Pip's balloon on the screen, with words in it. They leave by themselves: on a slow machine they may be gone by the time
 * the screen is measured, and what is asked is how they lie. Runs in the page.
 */
function speaking() {
  const say = /** @type {HTMLElement} */ (document.querySelector('.play-say'));
  const words = /** @type {HTMLElement} */ (say.querySelector('p'));
  say.hidden = false;
  if (!words.textContent) words.textContent = 'Put it down where there is room for it.';
}

/** Puts words in Pip's balloon and says whether picture, words and speaker stand in one row. Runs in the page. */
function oneRow(text) {
  const say = /** @type {HTMLElement} */ (document.querySelector('.play-say'));
  const words = /** @type {HTMLElement} */ (say.querySelector('p'));
  // Shown and measured in one go: the game may put the balloon away again between two steps of the test.
  say.hidden = false;
  words.textContent = text;
  const [p, speaker] = [words, say.querySelector('.play-read')].map((node) => node.getBoundingClientRect());
  const row = speaker.width && speaker.left >= p.right && speaker.top < p.bottom && speaker.bottom > p.top;
  return row ? null : { words: p.toJSON(), speaker: speaker.toJSON(), in: say.closest('.play')?.className };
}

/**
 * Puts every line in Pip's balloon at the top of the screen, as under a hand that points downwards or over a card, and
 * returns those that take more than four lines, or lie on a button. Runs in the page.
 */
function atTheTop([lines, card]) {
  const play = /** @type {HTMLElement} */ (document.querySelector('.play'));
  const say = /** @type {HTMLElement} */ (play.querySelector('.play-say'));
  const words = /** @type {HTMLElement} */ (say.querySelector('p'));
  const had = [say.classList.contains('play-say--up'), play.classList.contains('play--card'), words.textContent];
  say.classList.toggle('play-say--up', !card);
  play.classList.toggle('play--card', card);
  say.hidden = false;
  const buttons = [...play.querySelectorAll('.play-home, .play-run, .play-arc, .play-side .btn')].map((node) => node.getBoundingClientRect())
    .filter((box) => box.width);
  const found = [];
  for (const text of lines) {
    words.textContent = text;
    const rows = Math.round(words.getBoundingClientRect().height / parseFloat(getComputedStyle(words).lineHeight));
    const one = say.getBoundingClientRect();
    if (rows > 4) found.push(`${rows} rows: ${text}`);
    if (buttons.some((box) => one.left < box.right && one.right > box.left && one.top < box.bottom && one.bottom > box.top)) found.push(`on a button: ${text}`);
  }
  say.classList.toggle('play-say--up', had[0]);
  play.classList.toggle('play--card', had[1]);
  words.textContent = had[2];
  return found;
}

/** Every line that Pip says in this language. */
const linesOf = (locale) => Object.values(WORDS[locale]).flatMap((line) => (typeof line === 'string' ? [line] : Object.values(line)));

for (const [i, locale] of ['en', 'nl'].entries()) {
  test(`day one on a phone has everything in sight: ${locale}`, { timeout: 600_000 }, async () => {
    const server = await preview({ preview: { port: 4199 - 10 - i, strictPort: false } });
    const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
    try {
      for (const [width, height] of PHONES) {
        const context = await browser.newContext({ viewport: { width, height }, hasTouch: true });
        const page = await context.newPage();
        await page.addInitScript(([key, value]) => {
          window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
          if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
        }, [KEY, exportSave(sanitize({ locale, localeChosen: true, quality: 'low' }))]);
        await page.addInitScript(standInVoice, locale === 'nl' ? 'nl-BE' : 'en-GB');
        await page.goto(server.resolvedUrls.local[0]);
        await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 120_000 });
        await page.tap('[data-key="play"]');
        await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 120_000 });
        await page.waitForSelector('[data-key="item-teacups"]');
        const where = `${width}x${height} ${locale}`;
        // A tap skips the start (docs/explaining.md section 4): the view goes back to where the first ride is chosen.
        await page.touchscreen.tap(width / 2, 120);
        await page.waitForTimeout(2000);
        // The gate and Pip, on the screen and under no button.
        const unseen = await page.evaluate(() => [[32.5, 63], [30.75, 58.6]].filter(([x, y]) => {
          const [sx, sy] = window['__peek']().screenOf(x, y);
          return !(sx > 0 && sx < innerWidth && sy > 0 && sy < innerHeight && document.elementFromPoint(sx, sy)?.tagName === 'CANVAS');
        }));
        assert.deepEqual(unseen, [], `${where}: the gate and Pip`);
        assert.deepEqual(await page.evaluate(crowded), [], where);
        // A carousel on the grass: Undo comes, and the words keep clear of it, for a left hand too.
        await page.tap('[data-key="item-carousel"]');
        // A tile where it fits: elsewhere it would stay red, and nothing would be put down.
        const spot = await page.evaluate(() => window['__peek']().screenOf(29, 53.5));
        await page.touchscreen.tap(spot[0], spot[1]);
        await page.waitForSelector('[data-key="undo"]:not(.play-undo--rest)');
        // What was just put down stays in sight: neither its plate nor the words lie where the finger put it.
        await page.waitForSelector('.mark-tools');
        await page.waitForTimeout(500);
        await page.evaluate(speaking);
        const covered = await page.evaluate(([x, y]) => ['.mark-tools', '.play-say'].filter((name) => {
          const box = document.querySelector(name)?.getBoundingClientRect();
          return box && x > box.left && x < box.right && y > box.top && y < box.bottom;
        }), spot);
        assert.deepEqual(covered, [], `${where}: the carousel is in sight`);
        for (const left of [false, true]) {
          await page.evaluate((on) => {
            document.documentElement.classList.toggle('left-handed', on);
            window.dispatchEvent(new Event('resize'));
          }, left);
          await page.evaluate(speaking);
          assert.deepEqual(await page.evaluate(crowded), [], `${where}${left ? ', left hand' : ''}: with Undo`);
          for (const card of [false, true]) {
            assert.deepEqual(await page.evaluate(atTheTop, [linesOf(locale), card]), [], `${where}${left ? ', left hand' : ''}: at the top`);
          }
        }
        await page.evaluate(speaking);
        // With the card of a visitor open the words stand at the top and keep their own height, with the tray and Undo behind it.
        const tall = await page.evaluate(() => {
          const play = /** @type {HTMLElement} */ (document.querySelector('.play'));
          play.classList.add('play--card');
          const say = /** @type {HTMLElement} */ (document.querySelector('.play-say'));
          say.hidden = false;
          const { height } = say.getBoundingClientRect();
          play.classList.remove('play--card');
          return height;
        });
        assert.ok(tall < 160, `${where}: the words are ${tall} px high over a visitor's card`);
        // A line of up to sixteen letters is one row.
        assert.equal(await page.evaluate(oneRow, 'Rijd je mee? Ja!'), null, `${where}: a short line keeps its speaker beside it`);
        await context.close();
      }
    } finally {
      await browser.close();
      await new Promise((done) => server.httpServer.close(() => done(undefined)));
    }
  });
}
