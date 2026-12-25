/** Walking along and Pip's album on a small phone: tap somebody, take a photo, go back to it, come home again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

/** Where the visitors are on the screen; a tap meant for one lands on its body, above its feet. */
const visitors = () => {
  const peek = window['__peek']();
  return Array.from({ length: 60 }, (_, n) => peek.spotOf(n)).filter(Boolean).map((spot) => {
    const [x, y] = peek.screenOf(...spot);
    return [x, y - 8];
  });
};

/** Pushes the park until one of them lies in the middle, and gives back where that one is. */
async function bringIntoView(page) {
  await page.waitForFunction(() => window['__peek']().spotOf(0));
  for (let i = 0; i < 6; i++) {
    const [[x, y]] = await page.evaluate(visitors);
    if (Math.abs(x - 187) < 60 && Math.abs(y - 300) < 60) break;
    const push = (from, to) => Math.max(-150, Math.min(150, to - from));
    await page.mouse.move(187, 300);
    await page.mouse.down();
    await page.mouse.move(187 + push(x, 187), 300 + push(y, 300), { steps: 6 });
    // Held still before letting go, so that the park does not slide on.
    await page.waitForTimeout(150);
    await page.mouse.up();
  }
  return (await page.evaluate(visitors))[0];
}

test('walking along, a photo, back to it and home again', { timeout: 180_000 }, async () => {
  const server = await preview({ preview: { port: 4177, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'en-GB' });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.addInitScript(() => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
    });
    const t = () => page.evaluate(() => window['__peek']().t);
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    await page.tap('[data-key="play"]');
    await page.waitForFunction(() => window['__peek']().ready);
    await page.focus('.play-range');
    for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');

    const card = page.locator('.play-guest');
    await page.touchscreen.tap(...await bringIntoView(page));
    await card.waitFor();
    assert.ok((await card.locator('h2').textContent())?.trim());
    const box = await card.boundingBox();
    assert.ok(box && box.height <= 120, `the card is small: ${box?.height} px`);
    for (const key of ['guest-photo', 'follow']) {
      const button = await card.locator(`[data-key="${key}"]`).boundingBox();
      assert.ok(button && Math.min(button.width, button.height) >= 44, `${key} is large enough`);
    }
    // The cross is as large as the design asks, and not up against the camera.
    const [cross, camera] = [await card.locator('[data-key="follow"]').boundingBox(), await card.locator('[data-key="guest-photo"]').boundingBox()];
    assert.ok(cross && camera && Math.min(cross.width, cross.height) >= 52, `the cross is ${cross?.width}x${cross?.height}`);
    const apart = Math.hypot(Math.max(0, camera.x - cross.x - cross.width, cross.x - camera.x - camera.width), Math.max(0, camera.y - cross.y - cross.height));
    assert.ok(apart >= 8, `${apart} px between the cross and the camera`);
    await page.tap('[data-key="guest-photo"]');
    const taken = await t();
    await page.tap('[data-key="follow"]');

    // Later that day, the photo leads back.
    await page.focus('.play-range');
    for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');
    const now = await t();
    assert.ok(now > taken);
    await page.tap('[data-key="pack"]');
    await page.tap('[data-key="album"]');
    await page.locator('.album-photo img').first().tap();
    await page.tap('[data-key="album-go"]');
    await page.waitForSelector('.album-past');
    assert.equal(await page.isVisible('.play-range'), false, 'the sun cannot be turned there');
    assert.equal(await t(), now, 'today stays where it was');
    await page.tap('[data-key="album-back-today"]');
    await page.waitForSelector('.album-past', { state: 'detached' });
    await page.waitForSelector('.play-range');
    assert.equal(await t(), now);
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
});
