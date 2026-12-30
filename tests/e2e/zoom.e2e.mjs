/**
 * No zoom under a child's fingers, and a way back out of one, in a real browser with real touches. Two fingers on two
 * buttons zoom nothing (touch.e2e.mjs). Here: the grown-ups corner may be zoomed, a page that is zoomed all the same is
 * pinched back from the park and from a button, and a list still scrolls. Without `isMobile` Chromium never zooms.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';
import { onATablet } from 'pips-engine/testing/browser/game.mjs';
import { answerGate } from 'pips-engine/testing/browser/gate.mjs';

const KEY = 'pip-sunfair.v1';
const PHONE = { width: 375, height: 667 };

/** A save of day nine with one ride and most of the day still to come. */
function morning() {
  const state = newState();
  state.day = 9;
  const park = createPark(state);
  assert.ok(park.ask({ do: 'ride', kind: 'carousel', x: 40, y: 44 }, 0).ok);
  return exportSave(sanitize({ locale: 'en', quality: 'low', islands: [{ park: packPark(park.state), sun: 100 }] }));
}

/** Nothing is drawn, as in touch.e2e.mjs: these tests are about fingers. Runs in the page. */
function blind() {
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    window.WebGL2RenderingContext.prototype[name] = () => {};
  }
}

const scale = (page) => page.evaluate(() => window.visualViewport.scale);

/** Two fingers that start at `a` and `b` and move apart by `factor`, or together below 1. */
async function pinch(page, session, a, b, factor) {
  const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  await send('touchStart', [a]);
  await send('touchStart', [a, b]);
  for (let step = 1; step <= 12; step++) {
    const by = 1 + ((factor - 1) * step) / 12;
    await send('touchMove', [a, b].map(([x, y]) => [middle[0] + (x - middle[0]) * by, middle[1] + (y - middle[1]) * by]));
    await page.waitForTimeout(16);
  }
  await send('touchEnd', []);
  await page.waitForTimeout(400);
}

/** The built game on a phone with fingers, at the start screen. */
async function game(port, run) {
  const server = await preview({ preview: { port, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true, locale: 'en-GB' });
    await onATablet(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(blind);
    await page.addInitScript(() => { window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } }; });
    await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [KEY, morning()]);
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 90_000 });
    await run(page, await context.newCDPSession(page));
    assert.deepEqual(errors, []);
    await context.close();
  } finally {
    await browser.close();
    await server.close();
  }
}

/** As after a pinch in the grown-ups corner, or before a reload. */
async function zoomed(page, session) {
  await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 3 });
  await page.waitForSelector('html[data-zoomed]', { state: 'attached' });
  assert.ok(await scale(page) > 2.5, 'the page is not zoomed');
}

const pressKey = (page, key) => page.locator(`[data-key="${key}"]`).first().evaluate((button) => button.click());
const onPark = async (page) => {
  await pressKey(page, 'play');
  await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 90_000 });
};
/** Where on the glass the middle of this button is, on a page that shows only a part. */
async function onGlass(page, key) {
  const box = await page.locator(`[data-key="${key}"]`).first().boundingBox();
  assert.ok(box);
  const view = await page.evaluate(() => ({ left: window.visualViewport.offsetLeft, top: window.visualViewport.offsetTop, by: window.visualViewport.scale }));
  return [(box.x + box.width / 2 - view.left) * view.by, (box.y + box.height / 2 - view.top) * view.by];
}

test('the start screen and the settings of a child take no pinch, the grown-ups corner does', { timeout: 120_000 }, async () => {
  await game(4341, async (page, session) => {
    await pinch(page, session, [130, 330], [250, 330], 2);
    assert.equal(await scale(page), 1, 'two fingers zoomed the start screen');
    await page.tap('[data-key="settings"]');
    await pinch(page, session, [130, 330], [250, 330], 2);
    assert.equal(await scale(page), 1, 'two fingers zoomed the settings');
    await page.tap('[data-key="grownups"]');
    await answerGate(page, { locale: 'en' });
    await page.waitForSelector('.modal[data-grownup="true"]');
    await pinch(page, session, [130, 330], [250, 330], 2);
    assert.ok(await scale(page) > 1.5, 'the grown-ups corner did not zoom');
  });
});

test('a list still scrolls under a finger', { timeout: 120_000 }, async () => {
  await game(4342, async (page, session) => {
    await page.tap('[data-key="free"]');
    await page.waitForSelector('.beginnings-card');
    const list = page.locator('.beginnings-content');
    const before = await list.evaluate((el) => el.scrollTop);
    const send = (type, y) => session.send('Input.dispatchTouchEvent', { type, touchPoints: y === null ? [] : [{ x: 30, y }] });
    await send('touchStart', 500);
    for (let y = 480; y >= 250; y -= 20) {
      await send('touchMove', y);
      await page.waitForTimeout(16);
    }
    await send('touchEnd', null);
    await page.waitForTimeout(500);
    assert.ok(await list.evaluate((el) => el.scrollTop) > before, 'the list did not scroll');
  });
});

for (const from of ['the park', 'a button']) {
  test(`a zoomed page is pinched back from ${from}`, { timeout: 150_000 }, async () => {
    await game(from === 'the park' ? 4343 : 4344, async (page, session) => {
      await onPark(page);
      await zoomed(page, session);
      // Fingers are told where they are on the glass, which a zoom does not move.
      const low = [PHONE.width * 0.9, PHONE.height * 0.85];
      const first = from === 'the park' ? [PHONE.width * 0.1, PHONE.height * 0.45] : await onGlass(page, 'home');
      await pinch(page, session, first, low, 0.15);
      assert.ok(await scale(page) < 1.05, `still zoomed: ${await scale(page)}`);
      await page.waitForSelector('html:not([data-zoomed])', { state: 'attached' });
    });
  });
}
