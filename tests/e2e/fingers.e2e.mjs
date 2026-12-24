/**
 * Building in a real browser, at the size of a small phone and of a tablet: by touch, by mouse and by keyboard,
 * while the day runs and while a new one is being worked out. The tabs of paths and green come later in the game,
 * so the test shows their buttons itself.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { readPark } from '../../src/core/park/pack.js';

const SIZES = [{ width: 375, height: 667, port: 4181 }, { width: 1024, height: 768, port: 4182 }];

async function fingers(context, page) {
  const session = await context.newCDPSession(page);
  const send = (type, points) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  });
  return {
    async long(at) {
      await send('touchStart', [at]);
      await page.waitForTimeout(800);
      await send('touchEnd', []);
    },
    async drag(from, to) {
      await send('touchStart', [from]);
      for (let i = 1; i <= 8; i++) await send('touchMove', [[from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8]]);
      await send('touchEnd', []);
    },
    async pinch([x, y]) {
      await send('touchStart', [[x - 30, y]]);
      await send('touchStart', [[x - 30, y], [x + 30, y]]);
      for (let i = 1; i <= 6; i++) await send('touchMove', [[x - 30 - i * 8, y], [x + 30 + i * 8, y]]);
      await send('touchEnd', []);
    },
  };
}

for (const { width, height, port } of SIZES) {
  test(`building by touch, mouse and keyboard at ${width}x${height}`, { timeout: 120_000 }, async () => {
    const server = await preview({ preview: { port, strictPort: false } });
    const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
    try {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true });
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      await page.addInitScript(() => {
        window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
      });
      const time = () => page.evaluate(() => window['__peek']().t);
      const saved = () => page.evaluate(() => JSON.parse(window.localStorage.getItem('pip-sunfair.v1')).data.islands[0].park);
      /** How many stand there now. What was taken away by day stays in the park as the past. */
      const standing = async () => {
        const park = readPark(await saved());
        assert.ok(park, 'the saved park can be read back');
        const now = (list) => list.filter((stay) => stay.until === undefined).length;
        return { rides: now(park.rides), things: now(park.things), paths: now([...park.paths.values()]) };
      };
      const count = async (what, n) => {
        for (let i = 0; i < 50 && (await standing())[what] !== n; i++) await page.waitForTimeout(100);
        assert.equal((await standing())[what], n, what);
      };
      /** Opens a tab; one that the game does not show yet is shown by the test. */
      const tab = async (name) => {
        const button = page.locator(`[data-key="tab-${name}"]`);
        await button.evaluate((node) => { /** @type {HTMLElement} */ (node).hidden = false; });
        if (await button.getAttribute('aria-pressed') !== 'true') await button.tap();
        // The click of a tap comes a moment after the finger; a tab that the game does not show yet hides again.
        await page.waitForSelector(`[data-key="tab-${name}"][aria-pressed="true"]`, { state: 'attached' });
      };
      const at = (fx, fy) => /** @type {[number, number]} */ ([Math.round(width * fx), Math.round(height * fy)]);
      const touch = await fingers(context, page);

      await page.goto(server.resolvedUrls.local[0]);
      await page.waitForSelector('#loading.is-done', { state: 'attached' });
      await page.tap('[data-key="play"]');
      await page.waitForFunction(() => window['__peek']().ready);

      // By touch.
      await tab('rides');
      await page.tap('[data-key="item-carousel"]');
      // Left of the avenue, so that the ride comes under the finger.
      const middle = at(0.22, 0.5);
      await page.touchscreen.tap(...middle);
      await count('rides', 1);

      // A long press brings the bin; the second tap takes away, undo brings back.
      await tab('rides');
      await touch.long(middle);
      await page.tap('[data-key="bin-it"]');
      await count('rides', 0);
      await page.tap('[data-key="undo"]');
      await count('rides', 1);

      // Picked up with a tap, carried elsewhere with a drag.
      const before = await saved();
      await page.touchscreen.tap(...middle);
      await touch.drag(middle, at(0.78, 0.56));
      await page.waitForFunction((old) => JSON.parse(window.localStorage.getItem('pip-sunfair.v1')).data.islands[0].park !== old, before);
      await count('rides', 1);

      // By mouse, while the day runs, and once more while the new day is being worked out.
      await page.click('[data-key="run"]');
      await tab('rides');
      await page.click('[data-key="item-teacups"]');
      await page.mouse.click(...at(0.2, 0.58));
      await count('rides', 2);
      await tab('stalls');
      await page.click('[data-key="item-icecream"]');
      await page.mouse.click(...at(0.68, 0.64));
      await count('things', 1);
      await page.waitForFunction((t) => window['__peek']().t > t, await time());

      await tab('green');
      await page.tap('[data-key="item-tulip"]');
      await page.touchscreen.tap(...at(0.34, 0.45));
      await page.touchscreen.tap(...at(0.6, 0.47));
      await count('things', 3);

      const paved = (await standing()).paths;
      await tab('path');
      await touch.drag(at(0.5, 0.56), at(0.5, 0.68));
      await page.waitForTimeout(300);
      assert.ok((await standing()).paths > paved, 'the finger laid a path');

      // By keyboard: choose, walk, put down, throw away.
      await page.focus('[data-key="tab-rides"]');
      await page.keyboard.press('Enter');
      await page.focus('[data-key="item-caterpillar-train"]');
      await page.keyboard.press('Enter');
      // Down and then left, to open grass beside the avenue.
      for (const key of ['ArrowDown', 'ArrowDown', ...Array(6).fill('ArrowLeft')]) await page.keyboard.press(key);
      assert.equal(await page.locator('.mark-cursor').count(), 1);
      await page.keyboard.press('Enter');
      await count('rides', 3);
      await page.keyboard.press('Delete');
      await page.waitForSelector('[data-key="bin-it"]');
      await page.keyboard.press('Enter');
      await count('rides', 2);

      // Two fingers zoom the park and put nothing down, also with something chosen.
      await tab('green');
      await page.tap('[data-key="item-tree"]');
      const planted = (await standing()).things;
      await touch.pinch(at(0.5, 0.5));
      assert.equal((await standing()).things, planted, 'a pinch puts nothing down');
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
