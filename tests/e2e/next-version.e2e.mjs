/**
 * Pictures that do not come, in a real browser: a new version whose files this one cannot read takes over, and a file of
 * a set fails for a while. No ride may stay half there: it once left the bare frame of one sunflower wheel and nothing
 * at all of a second that was turned.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LANDSCAPE, key, launch, shot } from 'pips-engine/testing/browser/game.mjs';
import { nextVersion, serveFolder } from 'pips-engine/testing/browser/update.mjs';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';

/** A first island with a sunflower wheel as it was made and one that is turned. */
function wheels() {
  const state = newState('home');
  state.known = ['carousel', 'sunflower-wheel'];
  const park = createPark(state);
  for (const [x, y, face] of [[27, 46, 0], [34, 48, 1]]) {
    let fits = false;
    for (let i = 0; i < 81 && !fits; i++) {
      fits = park.ask({ do: 'ride', kind: 'sunflower-wheel', x: x + (i % 9), y: y + Math.floor(i / 9), face: /** @type {any} */ (face) }, 0).ok;
    }
    assert.ok(fits);
  }
  return exportSave(sanitize({ soundChosen: true, muted: true, quality: 'low', islands: [{ park: packPark(park.state) }] }));
}

/** The next deploy, which writes the shapes of the garden in a way that this version does not know. */
async function otherForm() {
  const folder = await nextVersion();
  const change = async (name, edit) => writeFile(join(folder, name), edit(await readFile(join(folder, name), 'utf8')));
  await change('sheets/garden.json', (text) => {
    const { packed, ...sheet } = JSON.parse(text);
    assert.ok(packed);
    return JSON.stringify({ ...sheet, later: packed });
  });
  await rm(join(folder, 'sheets/garden.shapes2.bin'));
  await change('sw.js', (text) => {
    const next = text.replace(/\{url:"sheets\/garden\.shapes2\.bin",revision:"[^"]*"\},?/, '')
      .replace(/url:"sheets\/garden\.json",revision:"[^"]*"/, 'url:"sheets/garden.json",revision:"next"');
    assert.notEqual(next, text);
    return next;
  });
  return folder;
}

const isNext = (page) => page.waitForFunction(() => document.querySelector('meta[name="next-version"]'), undefined, { timeout: 30_000 });

/**
 * The start screen has fetched what it gets ready for the first park. Chromium lets no new worker take over while the old
 * one still brings a file, and it may then hold on to the old one for minutes.
 */
async function atRest(page) {
  let last = Date.now();
  const more = () => { last = Date.now(); };
  page.on('request', more);
  while (Date.now() - last < 2500) await page.waitForTimeout(100);
  page.off('request', more);
}

async function started(browser, url, options = {}) {
  const context = await browser.newContext({ viewport: LANDSCAPE, hasTouch: true, locale: 'nl-NL', ...options });
  await context.addInitScript((save) => {
    window['__PIP_TEST__'] = { attach: (api) => { window['__pip'] = api; } };
    if (!window.localStorage.getItem('pip-sunfair.v1')) window.localStorage.setItem('pip-sunfair.v1', save);
  }, wheels());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return { context, page, errors, open: () => page.goto(url) };
}

test('a page that a new version took over makes room for it before it opens a park', { timeout: 240_000 }, async (t) => {
  const site = await serveFolder('/pips-sunfair/');
  const next = await otherForm();
  const browser = await launch();
  t.after(async () => {
    await browser.close();
    await site.close();
    await rm(next, { recursive: true, force: true });
  });
  for (const how of ['put away and taken up at once', 'taken over in plain sight']) {
    site.folder = 'dist';
    const { context, page, errors, open } = await started(browser, site.url);
    await open();
    await page.waitForSelector(key('play'));
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await page.waitForSelector(key('play'));
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await atRest(page);
    site.folder = next;
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((found) => found?.update()));
    await page.waitForSelector(key('update'), { timeout: 60_000 });
    assert.equal(await page.evaluate(() => document.querySelector('meta[name="next-version"]')), null);
    if (how.startsWith('put')) {
      // An iPad stops the page before it can reload, so that it goes on when it is seen again.
      await page.evaluate(() => {
        for (const value of ['hidden', 'visible']) {
          Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
          document.dispatchEvent(new Event('visibilitychange'));
        }
      });
    } else {
      await page.evaluate(() => {
        navigator.serviceWorker.addEventListener('controllerchange', () => { window['__taken'] = true; }, { once: true });
        navigator.serviceWorker.getRegistration().then((found) => found?.waiting?.postMessage({ type: 'SKIP_WAITING' }));
      });
      await page.waitForFunction(() => window['__taken'], undefined, { timeout: 30_000 });
      await page.waitForTimeout(1500);
      assert.equal(await page.evaluate(() => document.querySelector('meta[name="next-version"]')), null, 'no reload in plain sight');
      await page.click(key('play'));
    }
    await isNext(page);
    await page.waitForSelector(key('play'));
    assert.deepEqual(errors, [], how);
    await context.close();
  }
});

test('rides whose shapes do not come have a bandstand on their lot, and are there once the shapes are', { timeout: 240_000 }, async (t) => {
  const site = await serveFolder('/pips-sunfair/');
  const browser = await launch();
  t.after(async () => {
    await browser.close();
    await site.close();
  });
  const { context, page, errors, open } = await started(browser, site.url, { serviceWorkers: 'block' });
  let here = false;
  const asked = [];
  await context.route(/garden\.shapes2\.bin/, (route) => {
    asked.push(new URL(route.request().url()).search);
    return here ? route.continue() : route.abort();
  });
  await open();
  await page.click(key('play'));
  await page.waitForFunction(() => window['__pip']().ready, undefined, { timeout: 90_000 });
  await page.waitForFunction(() => window['__pip']().missing, undefined, { timeout: 30_000 });
  await shot(page, 'garden-missing');
  assert.deepEqual(asked.slice(0, 2), ['', '?fresh'], 'the second try goes past what was kept');
  here = true;
  await page.waitForFunction(() => !window['__pip']().missing, undefined, { timeout: 60_000 });
  await page.waitForTimeout(1500);
  await shot(page, 'garden-here');
  assert.deepEqual(errors, []);
});
