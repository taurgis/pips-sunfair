/**
 * The choice of a beginning in the built game (package TP1): from the start screen to the fair and back, a card
 * begun anew and brought back by finger and by key, the cards at four sizes, and the budgets of each park on a phone
 * and a tablet, by day and in the evening. Each park's day is the same in Node and in the browser engines.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { createServer, preview } from 'vite';
import { newState, packPark } from '../../src/core/park/index.js';
import { loadStore, saveStore } from '../../src/platform/store.js';
import { START } from '../../src/app/beginnings/index.js';
import { onATablet } from 'pips-engine/testing/browser/game.mjs';
import { BEGINNINGS } from '../../src/shared/beginnings.js';

/** The buttons of the choice that have just appeared have had their moment. */
const settled = (page) => page.waitForFunction(() => !document.querySelector('.beginnings [data-settling]'));

const root = fileURLToPath(new URL('../../', import.meta.url));
const MB = 1048576;

/** The save of a child whose first evening is behind: the free island is offered. */
function seeded() {
  const store = new Map();
  const had = globalThis.window;
  globalThis.window = /** @type {any} */ ({
    localStorage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) },
  });
  const home = packPark({ ...newState('home'), day: 2 });
  saveStore({
    ...loadStore(), soundChosen: true, muted: true, locale: 'nl', localeChosen: true,
    islands: [{ park: home, yesterday: null, free: null, album: [], help: {}, guests: {}, face: 0 }, null, null],
  });
  globalThis.window = had;
  return store.get('pip-sunfair.v1');
}

/** In the page: the save before the game starts, and what each frame asks of the graphics chip. */
function prepare(save) {
  window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
  if (!window.localStorage.getItem('pip-sunfair.v1')) window.localStorage.setItem('pip-sunfair.v1', save);
  const frame = { calls: 0, live: 0 };
  const most = { calls: 0, live: 0, frames: 0 };
  window['__most'] = most;
  window['__again'] = () => Object.assign(most, { calls: 0, live: 0, frames: 0 });
  const gl = window['WebGL2RenderingContext'].prototype;
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const real = gl[name];
    gl[name] = function counting(...args) {
      frame.calls += 1;
      // The live rides and their shadows: blocks of 32 triangles each (render/gl/shapes.js).
      if (name === 'drawArraysInstanced' && args[0] === this.TRIANGLES && args[2] === 96) frame.live += 32 * args[3];
      return real.apply(this, args);
    };
  }
  const next = () => {
    if (frame.calls) {
      most.calls = Math.max(most.calls, frame.calls);
      most.live = Math.max(most.live, frame.live);
      most.frames += 1;
    }
    frame.calls = 0;
    frame.live = 0;
    window.requestAnimationFrame(next);
  };
  window.requestAnimationFrame(next);
}

/** Nothing of the park is drawn: without a graphics chip the fair takes seconds a frame, and the way through needs none. */
function drawNothing() {
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    window.WebGL2RenderingContext.prototype[name] = () => {};
  }
}

async function withGame(run) {
  const server = await preview({ preview: { port: 4196, strictPort: false } });
  const browser = await chromium.launch({
    executablePath: process.env.PIP_CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const save = seeded();
    const problems = [];
    await run(async (viewport, { blind = false } = {}) => {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
      await onATablet(context);
      const page = await context.newPage();
      page.on('pageerror', (error) => problems.push(error.message));
      await page.addInitScript(prepare, save);
      if (blind) await page.addInitScript(drawNothing);
      await page.goto(server.resolvedUrls.local[0]);
      await page.waitForSelector('[data-key="free"]', { timeout: 60_000 });
      return page;
    });
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
}

/* The fair is large, this chip draws it in seconds a frame, and the other browser tests run beside: a busy machine takes long. */
const ready = (page) => page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 300_000 });
const stored = (page) => page.evaluate(() => window.localStorage.getItem('pip-sunfair.v1'));

/**
 * Every button of the cards is large enough, on the screen, and clear of the others. Four cards do not all stand on a
 * screen at once: the list scrolls, and each button is brought into sight before it is looked at.
 */
async function layout(page, size) {
  const [width, height] = size.split('x').map(Number);
  const boxes = await page.$$eval('.beginnings .btn', (nodes) => nodes.map((node) => {
    node.scrollIntoView({ block: 'nearest' });
    const { left, top, right, bottom } = node.getBoundingClientRect();
    // How far the list has moved, so that buttons seen at different moments are compared where they stand in it.
    const moved = node.closest('.beginnings-content').scrollTop;
    return { key: node.getAttribute('data-key'), left, top, right, bottom, moved };
  }));
  for (const box of boxes) {
    assert.ok(box.right - box.left >= 44 && box.bottom - box.top >= 44, `${size}: ${box.key} is too small`);
    assert.ok(box.left >= 0 && box.right <= width && box.top >= -0.5 && box.bottom <= height + 0.5, `${size}: ${box.key} leaves the screen`);
    for (const other of boxes) {
      if (other === box) continue;
      const apart = box.right + 8 <= other.left || other.right + 8 <= box.left
        || box.bottom + box.moved + 8 <= other.top + other.moved || other.bottom + other.moved + 8 <= box.top + box.moved;
      assert.ok(apart, `${size}: ${box.key} and ${other.key} are too close`);
    }
  }
}

test('from the start screen to the fair and back, begun anew and brought back, by finger and by key', { timeout: 420_000 }, () => withGame(
  async (open) => {
    const page = await open({ width: 375, height: 667 }, { blind: true });
    await page.tap('[data-key="free"]');
    await page.waitForSelector('[data-key="card-fair"]');
    assert.equal(await page.locator('.beginnings-card').count(), 1 + BEGINNINGS.length);
    await settled(page);
    await page.tap('[data-key="card-fair"]');
    await ready(page);
    assert.equal(await page.evaluate(() => window['__peek']().rides), 11);
    // Its sun runs (under two ticks a second, slower when frames are), and nothing of it is kept while nothing was done.
    await page.waitForFunction(() => window['__peek']().t > 222, undefined, { timeout: 120_000 });
    await page.tap('[data-key="home"]');
    await page.tap('[data-key="free"]');
    await page.waitForSelector('[data-key="card-fair"]');
    assert.equal(await page.locator('[data-key="anew-fair"]').count(), 0);
    assert.equal((await stored(page)).includes('\\"fair\\"') || (await stored(page)).includes('"fair":'), false);

    await settled(page);
    await page.tap('[data-key="card-fair"]');
    await ready(page);
    // The tray opens at the row of the kinds, or where it was used last.
    await page.tap('[data-key="build"]');
    await page.waitForSelector('[data-key="tab-rides"], [data-key="item-carousel"]');
    if (!(await page.locator('[data-key="item-carousel"]:visible').count())) await page.tap('[data-key="tab-rides"]');
    await page.tap('[data-key="item-carousel"]');
    const [sx, sy] = await page.evaluate(() => window['__peek']().screenOf(39.5, 50));
    await page.touchscreen.tap(sx, sy);
    await page.waitForFunction(() => window['__peek']().rides === 12, undefined, { timeout: 60_000 });
    await page.tap('[data-key="home"]');
    await page.tap('[data-key="free"]');
    await page.waitForSelector('[data-key="anew-fair"]');
    for (const [width, height] of [[320, 568], [375, 667], [667, 375], [768, 1024], [1024, 768]]) {
      await page.setViewportSize({ width, height });
      await layout(page, `${width}x${height}`);
    }
    await page.setViewportSize({ width: 375, height: 667 });
    await page.focus('[data-key="anew-fair"]');
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-key="back-fair"]');
    await settled(page);
    await page.tap('[data-key="back-fair"]');
    await page.waitForSelector('[data-key="anew-fair"]');
    await page.focus('[data-key="card-fair"]');
    await page.keyboard.press('Enter');
    await ready(page);
    assert.equal(await page.evaluate(() => window['__peek']().rides), 12, 'what was built is there again');
    // Back from the cards to the start screen with a key.
    await page.tap('[data-key="home"]');
    await page.tap('[data-key="free"]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('[data-key="free"]');
    assert.equal(await page.locator('.beginnings-card').count(), 0);
  },
));

const SCREENS = [
  { name: 'phone', viewport: { width: 375, height: 667 }, memory: 65 },
  { name: 'tablet', viewport: { width: 1024, height: 768 }, memory: 90 },
];

/** Drags the sun to this part of its arc. */
async function sunTo(page, part) {
  const arc = await page.locator('[data-key="sun"]').boundingBox();
  const y = arc.y + arc.height / 2;
  await page.mouse.move(arc.x + arc.width * 0.3, y);
  await page.mouse.down();
  await page.mouse.move(arc.x + arc.width * part, y, { steps: 8 });
  await page.mouse.up();
}

/** Some frames at this zoom; the wheel zooms about the middle. */
async function measured(page, wheel) {
  await page.mouse.move(180, 300);
  for (let i = 0; i < Math.abs(wheel); i++) await page.mouse.wheel(0, Math.sign(wheel) * 400);
  await page.waitForTimeout(3000);
  await page.evaluate(() => window['__again']());
  await page.waitForFunction(() => window['__most'].frames >= 6, undefined, { timeout: 180_000 });
  const most = await page.evaluate(() => window['__most']);
  return { ...most, bytes: await page.evaluate(() => window['__peek']().stats.bytes) };
}

for (const card of BEGINNINGS) for (const { name, viewport, memory } of SCREENS) {
  test(`the park "${card}" on a ${name} keeps to its budgets by day and in the evening`, { timeout: 900_000 }, (t) => withGame(
    async (open) => {
      const page = await open(viewport);
      await page.tap('[data-key="free"]');
      await settled(page);
      await page.tap(`[data-key="card-${card}"]`);
      await ready(page);
      // The sun runs, so the tap waits for a frame: on a busy runner that took more than the half minute a tap is given.
      await page.tap('[data-key="run"]', { timeout: 300_000 });
      // A runner has not the time for every park at every zoom: the fair at three, a lake as it opens (docs/progress/TP2.md).
      const zooms = /** @type {[string, number][]} */ (card === 'fair' ? [['opening', 0], ['close', -8], ['far', 16]] : [['opening', 0]]);
      for (const time of ['day', 'evening']) {
        if (time === 'evening') await sunTo(page, 0.91);
        for (const [zoom, wheel] of zooms) {
          const got = await measured(page, wheel);
          t.diagnostic(`${name}, ${time}, ${zoom}: ${got.calls} drawings, ${got.live} live triangles, ${(got.bytes / MB).toFixed(1)} MB`);
          assert.ok(got.calls <= 80, `${got.calls} drawings`);
          assert.ok(got.bytes <= memory * MB, `${(got.bytes / MB).toFixed(1)} MB`);
          if (zoom === 'opening') assert.ok(got.live <= 65_000, `${got.live} triangles of live rides`);
        }
        // Back to about the zoom it opened at.
        if (zooms.length > 1) await measured(page, -8);
      }
    },
  ));
}

/** Runs in Node and in the page alike: where everybody is at a few hours of the fair's day, as one text. */
async function whereAll([text, at]) {
  const { planDay } = await import(`${at}src/core/day/index.js`);
  const { createPark, everything, readPark } = await import(`${at}src/core/park/index.js`);
  const plan = planDay(createPark(everything(readPark(text))).dayInput()).result();
  const out = {};
  return [200, 500, 800, 1100].map((tick) => Array.from({ length: plan.count }, (_, n) => (
    plan.where(n, tick, out) ? `${out.x},${out.y},${out.doing}` : '-')).join(' ')).join('|');
}

for (const { name, launch } of [
  { name: 'Chromium', launch: () => chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined }) },
  { name: 'WebKit', launch: () => webkit.launch() },
]) {
  const skip = name === 'WebKit' && !process.env.CI && 'WebKit is only installed on GitHub';
  test(`each ready-made park gives the same day in ${name} as in Node`, { timeout: 300_000, skip }, async () => {
    const server = await createServer({
      configFile: false, root, logLevel: 'error', server: { port: 4197, strictPort: false }, optimizeDeps: { noDiscovery: true, include: [] },
    });
    await server.listen();
    const browser = await launch();
    try {
      const page = await browser.newPage();
      await page.goto(`${server.resolvedUrls.local[0]}src/core/day/constants.js`);
      for (const card of BEGINNINGS) {
        const here = await whereAll([START[card].park, new URL('../../', import.meta.url).href]);
        assert.equal(await page.evaluate(whereAll, [START[card].park, '/']), here, card);
      }
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
