/** A regular guest on a small phone: a finger on the thought over its head, and its card. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';

/** A park in which the first guest comes today. */
function save() {
  const state = newState();
  state.day = 9;
  const park = createPark(state);
  for (const ask of [{ do: 'ride', kind: 'carousel', x: 26, y: 46 }, { do: 'thing', kind: 'bench', x: 29, y: 50 }]) {
    assert.ok(park.ask(ask, 0).ok, ask.kind);
  }
  return exportSave(sanitize({ locale: 'en', islands: [{ park: packPark(park.state) }] }));
}

/** Pushes the park until the guest, the first visitor of the day, lies in the middle. */
async function bringIntoView(page) {
  await page.waitForFunction(() => window['__peek']().spotOf(0));
  for (let i = 0; i < 8; i++) {
    const [x, y] = await page.evaluate(() => window['__peek']().screenOf(...window['__peek']().spotOf(0)));
    if (Math.abs(x - 187) < 80 && Math.abs(y - 350) < 80) return;
    const push = (from, to) => Math.max(-150, Math.min(150, to - from));
    await page.mouse.move(187, 300);
    await page.mouse.down();
    await page.mouse.move(187 + push(x, 187), 300 + push(y, 350), { steps: 6 });
    // Held still before letting go, so that the park does not slide on.
    await page.waitForTimeout(150);
    await page.mouse.up();
  }
}

test('a tap on the thought of a regular guest opens its card with its book', { timeout: 180_000 }, async () => {
  const server = await preview({ preview: { port: 4183, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'en-GB' });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.addInitScript((text) => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
      window.localStorage.setItem('pip-sunfair.v1', text);
    }, save());
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    await page.tap('[data-key="play"]');
    await page.waitForFunction(() => window['__peek']().ready);
    await bringIntoView(page);

    const thought = page.locator('[data-key="guest-rabbit"]');
    await thought.waitFor();
    // The guest walks, so the thought never holds still: the finger goes where it is now.
    const under = await thought.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      return { x, y, itself: node.contains(document.elementFromPoint(x, y)) };
    });
    assert.ok(under.itself, 'the thought can be touched');
    await page.touchscreen.tap(under.x, under.y);
    const card = page.locator('.play-guest');
    await card.waitFor();
    assert.equal((await card.locator('h2').textContent())?.trim(), 'The shy rabbit');
    assert.equal(await card.locator('[data-picture="face-rabbit"]').count(), 1);
    assert.equal(await card.locator('[data-picture="wish-watch"]').count(), 1);
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
});
