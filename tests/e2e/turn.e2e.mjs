/** A phone on its side waits behind a picture, on the start screen and in the park, and a tablet plays on (pips-engine's test kit). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PORTRAIT, serveGame } from 'pips-engine/testing/browser/game.mjs';
import { turnTests } from 'pips-engine/testing/browser/turn.mjs';

const game = serveGame({ port: 4190, ready: (page) => page.waitForSelector('#loading.is-done', { state: 'attached' }) });

turnTests(game, {
  // The canvas is the whole window here.
  ownSize: false,
  async open(page) {
    await page.click('[data-key="play"]');
    await page.waitForFunction(() => window.__pip().ready, undefined, { timeout: 90_000 });
  },
});

test('a phone on its side asks to be held upright on the start screen too', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT, undefined, { screen: PORTRAIT });
  await page.setViewportSize({ width: 667, height: 375 });
  await page.locator('.turn').waitFor();
  assert.ok((await page.locator('.turn-words').textContent()).length > 5);
  assert.equal(await page.locator('[data-key="play"]').isVisible(), false);
  await page.setViewportSize(PORTRAIT);
  await page.locator('.turn').waitFor({ state: 'detached' });
  await page.locator('[data-key="play"]').waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});
