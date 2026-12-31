/**
 * @file The book "How it works" (docs/explaining.md section 5) on a phone and a tablet: the tiles of day nine, and "Show
 * me" tried for every topic. The hand comes within a second, points at something that is there and in sight, and doing
 * what it shows ends it.
 *
 * Its name sorts last on purpose: GitHub's three runners get the files in turn, so a new name in the middle moves every
 * file after it (zones.e2e.mjs).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';
import { byHand, drag } from './by-hand.mjs';

const KEY = 'pip-sunfair.v1';
const SIZES = [{ width: 375, height: 667, port: 4201 }, { width: 1024, height: 768, port: 4202 }];
/** Every topic of day nine, in the order in which they are tried: what one puts down, the next takes back or changes. */
const TOPICS = ['balloon', 'build', 'undo', 'change', 'faster', 'sun', 'follow', 'look', 'photo', 'cart', 'path', 'coaster',
  'bench', 'weather', 'feast', 'train', 'water'];
/** Has a card and no "Show me". */
const ONLY_TOLD = ['clouds'];

/** Day nine, with something that stands. */
function save() {
  const state = newState();
  Object.assign(state, { day: 9, cart: 6, known: [...state.known, 'coaster'] });
  const park = createPark(state);
  assert.ok(park.ask({ do: 'ride', kind: 'carousel', x: 27, y: 45 }, 0).ok);
  return exportSave(sanitize({ locale: 'en', quality: 'low', islands: [{ park: packPark(park.state) }] }));
}

/** The hand of the book where it is out: where it points and the way it drags. Runs in the page. */
function handNow() {
  const node = /** @type {HTMLElement|null} */ (document.querySelector('.coach-hand[data-of="guide"]'));
  const at = node && !node.hidden && /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(node.style.transform);
  if (!at) return null;
  // Its trail is the node before it.
  const own = /** @type {SVGElement} */ (node.previousElementSibling);
  const trail = own.style.display !== 'none' ? own : null;
  const others = [...document.querySelectorAll('.coach-hand:not([data-of])')].filter((one) => !/** @type {HTMLElement} */ (one).hidden);
  const way = trail?.querySelector('polyline')?.getAttribute('points')?.split(' ').map((pair) => pair.split(',').map(Number)) ?? null;
  const [x, y] = [Number(at[1]), Number(at[2])];
  const under = document.elementFromPoint(x, y);
  return {
    x, y, way, others: others.length, button: under?.closest('button')?.getAttribute('data-key') ?? null, park: under?.id === 'scene',
    inside: x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight
      && (!way || way.every(([a, b]) => a >= 0 && b >= 0 && a <= window.innerWidth && b <= window.innerHeight)),
  };
}

const second = (page, times = 1) => page.evaluate((n) => {
  for (let i = 0; i < n; i++) window['__second']();
}, times);
const peek = (page) => page.evaluate(() => {
  const now = window['__peek']();
  return { t: now.t, rides: now.rides, things: now.things, spot: now.screenOf(30, 48) };
});

/** Closes what a "Show me" left open, as a child would with its cross, so that the backpack is in sight again. */
async function putAway(page) {
  await second(page);
  for (const cross of ['[data-key="follow"]', '.play-about .play-close', '.play-close-tray', '.album .btn--close']) {
    if (await page.locator(cross).first().isVisible()) await page.locator(cross).first().tap();
    await second(page);
  }
}

/** Opens the backpack and the book in it. */
async function openBook(page) {
  await page.tap('[data-key="pack"]');
  await page.tap('[data-key="guide"]');
  await page.waitForSelector('.guide-tile', { timeout: 20_000 });
  // A card that has just come does not take a finger at once (ui/base/dialog.js).
  await second(page);
}

/** What a finger does with the hand: the whole way of a line, half of the sun's arc. */
async function follow(page, shown, id) {
  if (shown.way) await drag(page, id === 'sun' ? shown.way.slice(0, Math.ceil(shown.way.length / 2) + 1) : shown.way);
  else await page.touchscreen.tap(shown.x, shown.y);
}

/** "Show me" for one topic, and what the hand shows done, step by step. */
async function show(page, id) {
  await openBook(page);
  await page.tap(`[data-key="guide-${id}"]`);
  await second(page);
  await page.tap('[data-key="guide-show"]');
  await page.waitForSelector('.guide-card', { state: 'detached' });
  const before = await peek(page);
  await second(page);
  let shown = await page.evaluate(handNow);
  assert.ok(shown, `${id}: the hand is there within a second`);
  let steps = 0;
  while (shown && steps < 5) {
    assert.equal(shown.others, 0, `${id}: one hand at a time`);
    assert.ok(shown.inside, `${id}: the hand is in sight: ${JSON.stringify(shown)}`);
    assert.ok(shown.button || shown.park || shown.way, `${id}: the hand is on something: ${JSON.stringify(shown)}`);
    steps++;
    await follow(page, shown, id);
    // Long enough for the next step to show, far shorter than the time after which the hand gives up by itself.
    await second(page, 2);
    shown = await page.evaluate(handNow);
  }
  assert.equal(shown, null, `${id}: doing what the hand shows ends it`);
  return { before, after: await peek(page), steps };
}

for (const { width, height, port } of SIZES) {
  test(`every "Show me" works at ${width}x${height}`, { timeout: 900_000 }, async () => {
    const server = await preview({ preview: { port, strictPort: false } });
    const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
    try {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, locale: 'en-GB' });
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      await page.addInitScript(byHand);
      await page.addInitScript(([key, text]) => {
        if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, text);
      }, [KEY, save()]);
      await page.goto(server.resolvedUrls.local[0]);
      await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 120_000 });
      await page.tap('[data-key="play"]');
      await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 120_000 });
      await page.evaluate(() => window['__start']());
      await second(page, 3);

      await openBook(page);
      const ids = await page.$$eval('.guide-tile', (tiles) => tiles.map((tile) => tile.dataset.key.slice('guide-'.length)));
      assert.deepEqual(ids.sort(), [...TOPICS, ...ONLY_TOLD].sort());
      // The first time the book is open, nothing in it is new.
      assert.equal(await page.locator('.guide-dot').count(), 0);
      // Large enough to tap and to read.
      const sizes = await page.$$eval('.guide-tile', (tiles) => tiles.map((tile) => [
        Math.min(tile.offsetWidth, tile.offsetHeight), parseFloat(getComputedStyle(tile.querySelector('.guide-name')).fontSize),
      ]));
      assert.ok(sizes.every(([side, letters]) => side >= 64 && letters >= 16), JSON.stringify(sizes));
      // Closing gives the focus back to the backpack.
      await page.keyboard.press('Escape');
      await page.waitForSelector('.guide-card', { state: 'detached' });
      const focused = () => page.evaluate(() => document.activeElement?.getAttribute('data-key'));
      assert.equal(await focused(), 'pack');
      // By keyboard: a tile opens its card, "Show me" has the focus, and "All" comes back to the tile that was open.
      await openBook(page);
      await page.locator('[data-key="guide-sun"]').focus();
      await page.keyboard.press('Enter');
      await second(page);
      assert.equal(await focused(), 'guide-show');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await second(page);
      assert.equal(await focused(), 'guide-sun');
      await page.keyboard.press('Escape');
      await page.waitForSelector('.guide-card', { state: 'detached' });

      for (const id of ONLY_TOLD) {
        await openBook(page);
        await page.tap(`[data-key="guide-${id}"]`);
        await second(page);
        assert.equal(await page.$('[data-key="guide-show"]'), null, `${id}: nothing to show, so no button`);
        await page.tap('.guide-card .btn--close, .guide-card [aria-label="Close"]');
        await page.waitForSelector('.guide-card', { state: 'detached' });
      }

      for (const id of TOPICS) {
        // A balloon hangs only after somebody has missed something.
        if (id === 'balloon') {
          for (let i = 0; i < 200 && !(await page.$('[data-key="balloon-0"]')); i++) await second(page, 2);
          assert.ok(await page.$('[data-key="balloon-0"]'), 'a balloon hangs');
        }
        const { before, after, steps } = await show(page, id);
        await putAway(page);
        if (id === 'build' || id === 'weather') assert.equal(after.rides + after.things, before.rides + before.things + 1, `${id}: something stands`);
        if (id === 'undo') assert.equal(after.rides + after.things, before.rides + before.things - 1, 'undo takes it back');
        if (id === 'faster') assert.equal(steps, 2, 'faster, then pause');
        if (id === 'sun' || id === 'balloon') assert.notEqual(after.t, before.t, `${id}: the sun went`);
        if (id === 'look') assert.notDeepEqual(after.spot, before.spot, 'the view moved');
        if (id === 'coaster') assert.equal(after.rides, before.rides + 1, 'a coaster stands');
      }
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
