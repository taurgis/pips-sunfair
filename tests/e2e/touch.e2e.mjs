/**
 * What a child's hands do by the way, in a real browser with real touches: two fingers on two buttons, and whatever
 * else must not leave the screen stuck or swallow a tap.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const SIZES = [{ width: 375, height: 667 }, { width: 667, height: 375 }, { width: 1024, height: 768 }];

/** The built game in a browser with fingers, at the start screen, or on the park with `play`. */
async function game(size, port, run, { play = true } = {}) {
  const server = await preview({ preview: { port, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: size, hasTouch: true, isMobile: true, locale: 'en-GB' });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.addInitScript(() => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    if (play) {
      await page.tap('[data-key="play"]');
      await page.waitForFunction(() => window['__peek']().ready);
    }
    const session = await context.newCDPSession(page);
    const touch = (type, points) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
    const middle = async (key) => {
      const box = await page.locator(`[data-key="${key}"]`).boundingBox();
      assert.ok(box, `${key} is on the screen`);
      return /** @type {[number, number]} */ ([box.x + box.width / 2, box.y + box.height / 2]);
    };
    await run({ page, touch, middle });
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
}

test('two fingers on two buttons do not zoom the page', { timeout: 180_000 }, async () => {
  for (const size of SIZES) {
    await game(size, 4197, async ({ page, touch, middle }) => {
      for (const [one, two] of [['tab-rides', 'tab-stalls'], ['home', 'run']]) {
        const [a, b] = [await middle(one), await middle(two)];
        const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [u, v] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
        await touch('touchStart', [a]);
        await touch('touchStart', [a, b]);
        for (let step = 1; step <= 10; step++) {
          const by = step * 12;
          await touch('touchMove', [[a[0] - u * by, a[1] - v * by], [b[0] + u * by, b[1] + v * by]]);
          await page.waitForTimeout(30);
        }
        await touch('touchEnd', []);
        await page.waitForTimeout(400);
        assert.equal(await page.evaluate(() => window.visualViewport.scale), 1, `${one} and ${two} at ${size.width}x${size.height}`);
      }
      // Safari on iOS has events of its own for a pinch, which it keeps to even where `touch-action` says no.
      const stopped = await page.evaluate(() => ['gesturestart', 'gesturechange'].map((type) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        document.querySelector('[data-key="home"]')?.dispatchEvent(event);
        return event.defaultPrevented;
      }));
      assert.deepEqual(stopped, [true, true]);
    });
  }
});

test('the settings and the grown-ups corner still scroll with one finger', { timeout: 90_000 }, async () => {
  await game({ width: 568, height: 320 }, 4198, async ({ page, touch }) => {
    await page.tap('[data-key="settings"]');
    const card = page.locator('.modal-card').last();
    await card.waitFor();
    assert.ok(await card.evaluate((node) => node.scrollHeight > node.clientHeight), 'there is more than fits');
    const box = await card.boundingBox();
    assert.ok(box);
    const x = box.x + box.width / 2;
    await touch('touchStart', [[x, box.y + box.height - 20]]);
    for (let step = 1; step <= 8; step++) await touch('touchMove', [[x, box.y + box.height - 20 - step * 20]]);
    await touch('touchEnd', []);
    await page.waitForTimeout(500);
    assert.ok(await card.evaluate((node) => node.scrollTop > 0), 'it scrolled');
  }, { play: false });
});
