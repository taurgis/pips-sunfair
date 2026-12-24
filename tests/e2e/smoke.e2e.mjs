/** The built game in a real browser: it comes up without an error or a request to another host, also offline. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

test('the page comes up at the size of a small phone, and again with the network off', { timeout: 90_000 }, async () => {
  const server = await preview({ preview: { port: 4174, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const url = server.resolvedUrls.local[0];
    const context = await browser.newContext({ viewport: { width: 375, height: 667 } });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    page.on('request', (request) => {
      if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== new URL(url).origin) {
        problems.push(`request to another host: ${request.url()}`);
      }
    });
    await page.goto(url);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    // One visit is enough: the service worker keeps the whole game.
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    // Asked again and again: `waitForFunction` does not wait for a promise (docs/lessons.md).
    for (const until = Date.now() + 30_000; !(await page.evaluate(() => caches.keys().then((keys) => keys.length > 0)));) {
      assert.ok(Date.now() < until, 'the service worker keeps the game');
      await page.waitForTimeout(100);
    }
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
});
