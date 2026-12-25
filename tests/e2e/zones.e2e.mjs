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

      // A tulip the first time: Build, Green, Tulips and the grass.
      const grass = () => page.evaluate(() => window['__peek']().screenOf(33.5, 50.5));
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
