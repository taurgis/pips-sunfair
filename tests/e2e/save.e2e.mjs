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

/** How many bytes each picture in the database has. */
const pictures = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const request = window.indexedDB.open('pip-sunfair');
  request.onerror = () => reject(request.error);
  request.onsuccess = () => {
    const database = request.result;
    const done = (sizes) => {
      database.close();
      resolve(sizes);
    };
    if (!database.objectStoreNames.contains('photos')) return done([]);
    const all = database.transaction('photos').objectStore('photos').getAll();
    all.onsuccess = () => done(all.result.map((record) => record.bytes.byteLength));
    all.onerror = () => reject(all.error);
  };
}));

/** The picture is made after the tap. `waitForFunction` does not wait for a promise, so it is asked again and again. */
async function stored(page) {
  for (let left = 300; left > 0; left -= 1) {
    const sizes = await pictures(page);
    if (sizes.length) return sizes;
    await page.waitForTimeout(100);
  }
  return [];
}

/** The width of the picture on the first photo of the album, once it has loaded. */
const RUNS = [1, 2, 3].flatMap((n) => ['base', 'nostepback', 'noidle', 'nolisten'].map((v) => `${v}${n}`));

const pictureWidth = (page) => page.waitForFunction(() => {
  const image = document.querySelector('[data-key^="photo-"] img');
  return image instanceof window.HTMLImageElement && image.complete && image.naturalWidth;
}).then((handle) => handle.jsonValue());

for (const { name, port, launch, missing } of browsers) for (const diag of name === 'WebKit' ? RUNS : ['']) {
  test(`a photo keeps its picture when the page is opened again, in ${name} ${diag}`, { timeout: 90_000, skip: missing }, async () => {
    const server = await preview({ preview: { port: port + RUNS.indexOf(diag) * 100 + 100, strictPort: false } });
    const browser = await launch();
    try {
      const extra = diag === 'nosw' ? { serviceWorkers: 'block' } : {};
      const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, ...extra });
      await context.addInitScript((d) => { window['__diag'] = d.replace(/\d+$/, ''); }, diag);
      const problems = [];
      const open = async () => {
        const page = await context.newPage();
        const t0 = Date.now();
        const log = [];
        const waiting = new Set();
        page.on('request', (r) => waiting.add(r.url()));
        page.on('requestfinished', (r) => waiting.delete(r.url()));
        page.on('requestfailed', (r) => { waiting.delete(r.url()); log.push(`${Date.now() - t0} failed ${r.url()} ${r.failure()?.errorText}`); });
        page.on('console', (m) => log.push(`${Date.now() - t0} ${m.type()} ${m.text()}`));
        page.on('pageerror', (e) => log.push(`${Date.now() - t0} pageerror ${e.message} ${e.stack}`));
        page.on('pageerror', (error) => problems.push(error.message));
        page.on('console', (message) => {
          if (message.type() === 'error') problems.push(message.text());
        });
        await page.goto(server.resolvedUrls.local[0]);
        await page.waitForSelector('#loading.is-done', { state: 'attached' });
        await page.tap('[data-key="play"]');
        // The start screen stays in front until the park is there: a key pressed before that reaches nothing.
        try {
          await page.waitForSelector('[data-key="play"]', { state: 'hidden' });
        } finally {
          const alive = await page.evaluate(() => new Promise((r) => {
            let n = 0;
            const f = () => { n++; requestAnimationFrame(f); };
            requestAnimationFrame(f);
            setTimeout(() => r({ frames: n, sw: Boolean(navigator.serviceWorker?.controller), diag: window['__diag'] }), 2000);
          })).catch((e) => String(e));
          console.log(`DIAG ${diag} ${JSON.stringify(alive)}\nDIAG ${log.join('\nDIAG ')}\nDIAG waiting ${[...waiting].join(' ')}`);
        }
        return page;
      };

      const first = await open();
      // On the first day the camera comes in the afternoon: the sun there by the keys.
      await first.focus('.play-range');
      for (let i = 0; i < 7; i++) await first.keyboard.press('PageUp');
      await first.tap('[data-key="photo"]');
      const sizes = await stored(first);
      assert.equal(sizes.length, 1, 'the picture is in the database');
      assert.ok(sizes[0] > 0, 'and it is not empty');
      const saved = await first.evaluate(() => JSON.parse(window.localStorage.getItem('pip-sunfair.v1')).data.islands[0].album.length);
      assert.equal(saved, 1);

      // Closed, not reloaded: a reload while the sheets are still coming reports each of them as failed.
      first.removeAllListeners();
      await first.close();
      const again = await open();
      await again.tap('[data-key="pack"]');
      await again.tap('[data-key="album"]');
      assert.ok(await pictureWidth(again) > 0);
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
