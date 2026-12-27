/** A phone on its side waits behind a picture, and the game goes on when it is upright again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const UPRIGHT = { width: 375, height: 667 };

test('a phone on its side asks to be held upright', { timeout: 180_000 }, async () => {
  const server = await preview({ preview: { port: 4190, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: UPRIGHT, hasTouch: true, locale: 'nl-NL' });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    await page.setViewportSize({ width: 667, height: 375 });
    await page.locator('.turn').waitFor();
    assert.ok((await page.locator('.turn-words').textContent()).length > 5);
    assert.equal(await page.locator('[data-key="play"]').isVisible(), false);
    await page.setViewportSize(UPRIGHT);
    await page.locator('.turn').waitFor({ state: 'detached' });
    await page.locator('[data-key="play"]').waitFor();
    // A tablet on its side plays on.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(500);
    assert.equal(await page.locator('.turn').count(), 0);
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
});
