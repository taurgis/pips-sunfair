/**
 * A first and a second day with the network gone after one visit: the server is stopped, so whatever the game still
 * needs has to come out of the service worker. The page is closed (reloaded) at moments where a child might close it,
 * and nothing is lost: not what was put down, not where the sun stood. In Chromium, and in WebKit where it is
 * installed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';

const DAY = 1200;
/**
 * Not the game's: a reload breaks off a picture that is still being decoded from memory (WebKit says so of its `blob:`
 * address), and with the server gone the browser's own look for a newer worker finds nothing.
 */
const CUT_OFF = /localhost:\d+\/[0-9a-f-]{36} due to access control checks|\/sw\.js\]$/;
const BROWSERS = [
  { name: 'Chromium', port: 4191, launch: () => chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined }) },
  { name: 'WebKit', port: 4192, launch: () => webkit.launch(), missing: !existsSync(webkit.executablePath()) && 'WebKit is not installed' },
];

/** In the page: the test hook, and nothing is drawn, so that a slow machine is not waited for. */
function hooked() {
  window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
  for (const gl of [window['WebGL2RenderingContext']].filter(Boolean)) {
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      if (gl.prototype[name]) gl.prototype[name] = () => {};
    }
  }
}

const peek = (page) => page.evaluate(() => {
  const { island, t, rides, open, ready } = window['__peek']();
  return { island, t, rides, open, ready };
});

/** Asked again and again: `waitForFunction` does not wait for a promise (docs/lessons.md). */
async function until(page, question, what) {
  for (const end = Date.now() + 60_000; !(await page.evaluate(question));) {
    assert.ok(Date.now() < end, what);
    await page.waitForTimeout(100);
  }
}

async function loaded(page) {
  await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 60_000 });
}

async function play(page) {
  await page.tap('[data-key="play"]');
  await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 60_000 });
}

/** The sun by hand, to a share of the way along the arc; past the end for the evening. */
async function sunTo(page, share) {
  const arc = await page.locator('[data-key="sun"]').boundingBox();
  const y = arc.y + arc.height / 2;
  await page.mouse.move(arc.x + 4, y);
  await page.mouse.down();
  await page.mouse.move(arc.x + arc.width * share, y, { steps: 6 });
  await page.mouse.up();
}

/** A ride of the strip, put down on this tile, where it fits: nothing is moved to another place. */
async function ride(page, kind, x, y) {
  const before = (await peek(page)).rides;
  // The tray opens where it was used last; else at the row of the kinds.
  for (const way of ['[data-key="build"]', '[data-key="tab-rides"]']) {
    if (!(await page.locator(`[data-key="item-${kind}"]:visible`).count()) && await page.isVisible(way)) await page.tap(way);
  }
  await page.tap(`[data-key="item-${kind}"]`);
    // The first tap ends the start and the view is back at once: a finger aims at what the next frame shows.
    await page.evaluate(() => new Promise((drawn) => { window.requestAnimationFrame(() => window.requestAnimationFrame(drawn)); }));
  const [sx, sy] = await page.evaluate(([tx, ty]) => window['__peek']().screenOf(tx, ty), [x, y]);
  await page.touchscreen.tap(sx, sy);
  await page.waitForFunction((n) => window['__peek']().rides === n, before + 1, { timeout: 30_000 });
}

/** The page is closed and opened again, without a network. */
async function again(page) {
  await page.reload();
  await loaded(page);
  await play(page);
}

/** The evening card is there and its buttons have had their moment (ui/play/evening.js). */
async function evening(page) {
  await page.waitForSelector('.play-evening:not([hidden])', { timeout: 30_000 });
  await page.waitForFunction(() => !document.querySelector('.play-evening [data-settling]'));
}

async function toNextMorning(page) {
  await sunTo(page, 1.1);
  await evening(page);
  await page.tap('[data-key="letter-plain"]');
  await page.waitForFunction(() => window['__peek']().t < 100, undefined, { timeout: 30_000 });
}

for (const { name, port, launch, missing } of BROWSERS) {
  const skip = missing && !process.env.CI ? missing : false;
  test(`two days with the network off after one visit, in ${name}`, { timeout: 300_000, skip }, async () => {
    const server = await preview({ preview: { port, strictPort: false } });
    const browser = await launch();
    let serving = true;
    const stop = async () => {
      if (serving) await server.close();
      serving = false;
    };
    try {
      const url = server.resolvedUrls.local[0];
      const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'en-GB' });
      const page = await context.newPage();
      const problems = [];
      // WebKit hands the cut address to the page as an error too, with its first letters taken for the error's name.
      page.on('pageerror', (error) => {
        if (!CUT_OFF.test(error.message)) problems.push(error.message);
      });
      page.on('console', (message) => {
        const where = `${message.text()} [${message.location().url}]`;
        if (message.type() === 'error' && !CUT_OFF.test(where)) problems.push(where);
      });
      page.on('request', (request) => {
        if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== new URL(url).origin) {
          problems.push(`request to another host: ${request.url()}`);
        }
      });
      await page.addInitScript(hooked);
      /** What the page asked for and has not had yet. */
      const coming = new Set();
      page.on('request', (request) => { if (/^https?:/.test(request.url())) coming.add(request); });
      page.on('requestfinished', (request) => coming.delete(request));
      page.on('requestfailed', (request) => coming.delete(request));
      await page.goto(url);
      await loaded(page);
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      // The page that brought the worker is served by it from now on, without being opened again.
      await until(page, () => Boolean(navigator.serviceWorker.controller), 'the service worker takes the first page');
      // What the page asked the server for before that still has to arrive.
      for (const end = Date.now() + 60_000; coming.size;) {
        assert.ok(Date.now() < end, `still on their way: ${[...coming].map((request) => request.url()).join(' ')}`);
        await page.waitForTimeout(100);
      }
      await stop();

      // Day one, on the page that is still open: all of it out of what the visit kept.
      await play(page);
      await ride(page, 'carousel', 24, 47);
      await sunTo(page, 0.4);
      const noon = (await peek(page)).t;
      assert.ok(noon > 200 && noon < 900, `the sun is dragged, not at ${noon}`);
      await ride(page, 'teacups', 28.5, 53);

      // Closed at once after putting something down, in the middle of the day.
      await again(page);
      let now = await peek(page);
      assert.equal(now.rides, 2, 'both rides are there');
      assert.ok(now.t >= Math.floor(noon) && now.t < noon + 120, `the sun stands where it stood, not at ${now.t} after ${noon}`);

      await toNextMorning(page);
      // Day two.
      await ride(page, 'caterpillar-train', 29, 48.5);
      await sunTo(page, 0.6);
      // Home: the start screen shows the park as it was left.
      await page.tap('[data-key="home"]');
      await page.waitForSelector('.home-last', { state: 'attached', timeout: 30_000 });
      await again(page);
      now = await peek(page);
      assert.equal(now.rides, 3);
      assert.ok(now.t > 400, `the afternoon of day two, not ${now.t}`);

      // The second evening, closed while its card is up: it comes back with the card.
      await sunTo(page, 1.1);
      await page.waitForSelector('.play-evening:not([hidden])', { timeout: 30_000 });
      await again(page);
      await evening(page);
      assert.equal((await peek(page)).t, DAY);
      await page.tap('[data-key="letter-plain"]');
      await page.waitForFunction(() => window['__peek']().t < 100, undefined, { timeout: 30_000 });
      // With many hearts a cloud has gone, and the giant that slept there is a ride too. How many depends on the moment
      // at which the sun was let go.
      now = await peek(page);
      assert.ok(now.open === 1 || now.open === 2, `the meadow, and the garden at most: ${now.open}`);
      assert.equal(now.rides, 3 + (now.open - 1), 'and day three begins with all of it');
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await stop();
    }
  });
}
