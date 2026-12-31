/**
 * The budget of docs/architecture.md section 8 on a real first day of the built game: drawings in a frame, the picture
 * memory the painter holds, and what is sent for the first visit. Counts only, which are the same on every machine.
 * Triangles are printed: all of a frame, while the limit of 45,000 is for the live rides alone. Drawings are counted
 * and not carried out: without a graphics chip one frame takes about a second, and the waits would time that.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { root } from '../helpers/files.mjs';
import { LATER_SETS, OLD_FORM, ON_DEMAND } from '../../tools/pack/later.mjs';

const MB = 1048576;
const SCREENS = [
  { name: 'phone', viewport: { width: 375, height: 667 }, memory: 70 },
  { name: 'tablet', viewport: { width: 1024, height: 768 }, memory: 100 },
];

/** In the page: what each frame asked of the graphics chip, and the long tasks. */
function counted() {
  window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
  const frame = { calls: 0, triangles: 0 };
  const most = { calls: 0, triangles: 0, task: 0, frames: 0 };
  window['__most'] = most;
  window['__again'] = () => Object.assign(most, { calls: 0, triangles: 0, task: 0, frames: 0 });
  const gl = window['WebGL2RenderingContext'].prototype;
  for (const [name, corners, copies] of [['drawArrays', 2, null], ['drawElements', 1, null],
    ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) {
    gl[name] = function counting(...args) {
      frame.calls += 1;
      const each = args[0] === this.TRIANGLE_STRIP ? args[corners] - 2 : args[corners] / 3;
      frame.triangles += each * (copies === null ? 1 : args[copies]);
    };
  }
  const next = () => {
    if (frame.calls) {
      most.calls = Math.max(most.calls, frame.calls);
      most.triangles = Math.max(most.triangles, frame.triangles);
      most.frames += 1;
    }
    frame.calls = 0;
    frame.triangles = 0;
    window.requestAnimationFrame(next);
  };
  window.requestAnimationFrame(next);
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) most.task = Math.max(most.task, entry.duration);
  }).observe({ type: 'longtask', buffered: true });
}

/** A first day up to noon: the three rides of the cart and a stall, then the sun half way. */
async function firstDay(page) {
  await page.tap('[data-key="play"]');
  await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 60_000 });
  let rides = 0;
  for (const [kind, x, y] of [['carousel', 24, 47], ['teacups', 28, 52], ['caterpillar-train', 22, 51.5]]) {
    // The tray opens where it was used last; else at the row of the kinds.
    for (const way of ['[data-key="build"]', '[data-key="tab-rides"]']) {
      if (!(await page.locator(`[data-key="item-${kind}"]:visible`).count()) && await page.isVisible(way)) await page.tap(way);
    }
    await page.tap(`[data-key="item-${kind}"]`);
    // The first tap ends the start and the view is back at once: a finger aims at what the next frame shows.
    await page.evaluate(() => new Promise((drawn) => { window.requestAnimationFrame(() => window.requestAnimationFrame(drawn)); }));
    const [sx, sy] = await page.evaluate(([tx, ty]) => window['__peek']().screenOf(tx, ty), [x, y]);
    await page.touchscreen.tap(sx, sy);
    rides += 1;
    await page.waitForFunction((n) => window['__peek']().rides === n, rides, { timeout: 30_000 });
  }
  const arc = await page.locator('[data-key="sun"]').boundingBox();
  const y = arc.y + arc.height / 2;
  await page.mouse.move(arc.x + 4, y);
  await page.mouse.down();
  await page.mouse.move(arc.x + arc.width / 2, y, { steps: 6 });
  await page.mouse.up();
}

for (const { name, viewport, memory } of SCREENS) {
  test(`a first day on a ${name}: drawings and picture memory are within the budget`, { timeout: 300_000 }, async (t) => {
    const server = await preview({ preview: { port: 4193, strictPort: false } });
    const browser = await chromium.launch({
      executablePath: process.env.PIP_CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, locale: 'en-GB' });
      const page = await context.newPage();
      await page.addInitScript(counted);
      await page.goto(server.resolvedUrls.local[0]);
      await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 60_000 });
      await firstDay(page);
      await page.evaluate(() => window['__again']());
      await page.waitForFunction(() => window['__most'].frames >= 10, undefined, { timeout: 120_000 });
      const most = await page.evaluate(() => window['__most']);
      const bytes = await page.evaluate(() => window['__peek']().stats.bytes);
      t.diagnostic(`${name}: ${most.calls} drawings, ${Math.round(most.triangles)} triangles, ${(bytes / MB).toFixed(1)} MB of pictures`);
      t.diagnostic(`${name}: longest task while the day runs ${Math.round(most.task)} ms (nothing drawn)`);
      assert.ok(most.calls <= 80, `${most.calls} drawings in a frame, 80 allowed`);
      assert.ok(bytes <= memory * MB, `${(bytes / MB).toFixed(1)} MB of pictures, ${memory} allowed`);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}

/** The sheets of these sets, by the start of their names. */
const sheetsOf = (sets) => new RegExp(`^sheets[\\/](${sets.join('|')})[.-]`);

/** Shapes in the old form lie on the server for a version from before only: this one never asks for them. */
const forOld = new RegExp(`^sheets[\\/](${OLD_FORM.join('|')})\\.shapes\\.bin$`);

/** What the game keeps for offline, as GitHub Pages sends it (code and data compressed, pictures as they are), but `skip`. */
function sent(folder, skip) {
  let all = 0;
  let screen = 0;
  for (const name of readdirSync(folder, { recursive: true })) {
    const file = join(folder, String(name));
    if (!/\.(js|css|html|png|webp|svg|woff2|txt|bin|json|webmanifest)$/.test(file) || /^(icons|splash|measure)\b/.test(String(name))) continue;
    if (!statSync(file).isFile() || skip.test(String(name)) || forOld.test(String(name))) continue;
    const bytes = readFileSync(file);
    const size = /\.(png|webp|woff2)$/.test(file) ? bytes.length : gzipSync(bytes).length;
    all += size;
    // The first screen: the page, its code, its style and the two fonts.
    if (!/^sheets\b/.test(String(name)) && /\.(js|css|html|woff2)$/.test(file) && !/^(sw|workbox)/.test(String(name))) screen += size;
  }
  return { all, screen };
}

test('the first visit sends at most 7.3 MB, the first screen 1.5 MB of it, and all that is ever kept 8 MB', (t) => {
  // The first visit: without the sets that this version never draws, and without the rides fetched later.
  const first = sent(join(root, 'dist'), sheetsOf([...LATER_SETS, ...ON_DEMAND]));
  // All that is kept offline once every ride has come.
  const kept = sent(join(root, 'dist'), sheetsOf(LATER_SETS));
  t.diagnostic(`sent on the first visit: ${(first.all / MB).toFixed(2)} MB, the first screen ${(first.screen / MB).toFixed(2)} MB`);
  t.diagnostic(`kept when everything has come: ${(kept.all / MB).toFixed(2)} MB`);
  assert.ok(first.all <= 7.3 * MB, `${(first.all / MB).toFixed(2)} MB on the first visit`);
  assert.ok(first.screen <= 1.5 * MB, `${(first.screen / MB).toFixed(2)} MB`);
  assert.ok(kept.all <= 8 * MB, `${(kept.all / MB).toFixed(2)} MB kept`);
});
