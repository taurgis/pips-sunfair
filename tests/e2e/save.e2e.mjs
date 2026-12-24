/**
 * The save in a real browser, Chromium and WebKit: a photo and its picture are there after the page is
 * closed and opened again, in IndexedDB and in the save.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';

/** GitHub installs both; a machine with only Chromium still checks that one. */
const browsers = [
  { name: 'Chromium', port: 4176, launch: () => chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined }) },
  { name: 'WebKit', port: 4177, launch: () => webkit.launch(), missing: !existsSync(webkit.executablePath()) && 'WebKit is not installed' },
];

/**
 * Waits until one picture is in the database. Asked again and again: `waitForFunction` does not wait for a
 * predicate that returns a promise, and a database only answers with one.
 */
async function stored(page) {
  const count = () => page.evaluate(() => new Promise((resolve) => {
    const request = window.indexedDB.open('pip-sunfair');
    request.onsuccess = () => {
      const database = request.result;
      const done = (value) => {
        database.close();
        resolve(value);
      };
      if (!database.objectStoreNames.contains('photos')) return done(0);
      const counted = database.transaction('photos').objectStore('photos').count();
      counted.onsuccess = () => done(counted.result);
      counted.onerror = () => done(0);
    };
    request.onerror = () => resolve(0);
  }));
  for (const until = Date.now() + 30_000; await count() !== 1;) {
    assert.ok(Date.now() < until, 'the picture came into the database');
    await page.waitForTimeout(100);
  }
}

/** The width of the picture on the first photo of the album, once it has loaded. */
const pictureWidth = (page) => page.waitForFunction(() => {
  const image = document.querySelector('[data-key^="photo-"] img');
  return image instanceof window.HTMLImageElement && image.complete && image.naturalWidth;
}).then((handle) => handle.jsonValue());

for (const { name, port, launch, missing } of browsers) {
  test(`a photo keeps its picture when the page is opened again, in ${name}`, { timeout: 90_000, skip: missing }, async () => {
    const server = await preview({ preview: { port, strictPort: false } });
    const browser = await launch();
    try {
      const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true });
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      await page.goto(server.resolvedUrls.local[0]);
      await page.waitForSelector('#loading.is-done', { state: 'attached' });
      await page.tap('[data-key="play"]');
      await page.tap('[data-key="photo"]');
      // The picture is made after the tap: wait until it is in the database.
      await stored(page);
      const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem('pip-sunfair.v1')).data.islands[0].album.length);
      assert.equal(saved, 1);

      await page.reload();
      await page.waitForSelector('#loading.is-done', { state: 'attached' });
      await page.tap('[data-key="play"]');
      await page.tap('[data-key="album"]');
      assert.ok(await pictureWidth(page) > 0);
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
