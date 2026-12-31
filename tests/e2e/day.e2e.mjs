/** A whole day in a real browser at the size of a small phone: a ride is put down, the sun dragged, the evening reached. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

test('a ride is put down, the sun dragged, the evening reached and the next morning begun', { timeout: 90_000 }, async () => {
  const server = await preview({ preview: { port: 4175, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    await page.addInitScript(() => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
    });
    const peek = () => page.evaluate(() => {
      const { island, t, rides, ready } = window['__peek']();
      return { island, t, rides, ready };
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });

    await page.tap('[data-key="play"]');
    await page.waitForFunction(() => window['__peek']().ready);
    // On the first morning the rides lie open already.
    await page.tap('[data-key="item-carousel"]');
    // The first tap ends the start and the view is back at once: a finger aims at what the next frame shows.
    await page.evaluate(() => new Promise((drawn) => { window.requestAnimationFrame(() => window.requestAnimationFrame(drawn)); }));
    const [x, y] = await page.evaluate(() => window['__peek']().screenOf(24, 47));
    await page.touchscreen.tap(x, y);
    await page.waitForFunction(() => window['__peek']().rides === 1);

    // The sun, by hand: from the left end of the arc to past its right end.
    const arc = await page.locator('[data-key="sun"]').boundingBox();
    const middle = arc.y + arc.height / 2;
    await page.mouse.move(arc.x + 4, middle);
    await page.mouse.down();
    await page.mouse.move(arc.x + arc.width / 2, middle, { steps: 6 });
    const noon = (await peek()).t;
    assert.ok(noon > 300 && noon < 900, `half way the arc is half way the day, not ${noon}`);
    await page.mouse.move(arc.x + arc.width + 20, middle, { steps: 6 });
    await page.mouse.up();

    await page.waitForSelector('.play-evening:not([hidden])');
    // Its buttons wait a moment before a finger counts.
    await page.waitForFunction(() => !document.querySelector('.play-evening [data-settling]'));
    assert.equal((await peek()).t, 1200);
    await page.tap('[data-key="letter-plain"]');
    // The new morning, and the sun runs by itself from there.
    await page.waitForFunction(() => window['__peek']().t < 100);
    assert.equal((await peek()).rides, 1, 'what was put down is still there the next morning');
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
});
