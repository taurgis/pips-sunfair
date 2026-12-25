/**
 * A lake with an island and a bridge, drawn with a finger in a real browser, at the size of a small phone and of a
 * tablet: a round that misses its beginning, a second stroke beside it, grass in a round, a path across, grass, Undo, and water laid by keys.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark, readPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';
import { gridOf } from '../../src/core/park/grid.js';
import { block } from '../core/park/water.js';

const SIZES = [{ width: 375, height: 667, port: 4191 }, { width: 1024, height: 768, port: 4192 }];
const KEY = 'pip-sunfair.v1';

/** A park of a day on which water has come. */
function fresh() {
  const state = newState();
  state.day = 12;
  state.known.push('coaster');
  return createPark(state);
}

const save = () => exportSave(sanitize({ locale: 'en', quality: 'low', islands: [{ park: packPark(fresh().state) }] }));

/** One finger along points of the screen, in small steps as a hand makes them. */
async function fingers(context, page) {
  const session = await context.newCDPSession(page);
  const send = (type, points) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  });
  return async (points) => {
    await send('touchStart', [points[0]]);
    for (let p = 1; p < points.length; p++) {
      const [from, to] = [points[p - 1], points[p]];
      for (let i = 1; i <= 10; i++) await send('touchMove', [[from[0] + ((to[0] - from[0]) * i) / 10, from[1] + ((to[1] - from[1]) * i) / 10]]);
    }
    await send('touchEnd', []);
  };
}

for (const { width, height, port } of SIZES) {
  test(`a lake with an island and a bridge is drawn by touch at ${width}x${height}`, { timeout: 600_000 }, async () => {
    const server = await preview({ preview: { port, strictPort: false } });
    const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
    try {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true });
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      await page.addInitScript(([key, text]) => {
        window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
        if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, text);
      }, [KEY, save()]);
      await page.goto(server.resolvedUrls.local[0]);
      /* The other browser tests run beside this one: a busy machine takes long over the first day. */
      await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 120_000 });
      await page.tap('[data-key="play"]');
      await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 120_000 });

      const finger = await fingers(context, page);
      const park = async () => readPark(await page.evaluate((key) => JSON.parse(window.localStorage.getItem(key)).data.islands[0].park, KEY));
      const now = (map) => [...(map ?? [])].filter(([, stay]) => stay.until === undefined).map(([tile]) => tile);
      /** The water and the paths that are there, once they are as wanted. */
      const until = async (good, why) => {
        let seen;
        for (let i = 0; i < 300; i++) {
          const state = await park();
          seen = { water: now(state.water), paths: now(state.paths) };
          if (good(seen)) return seen;
          await page.waitForTimeout(100);
        }
        return assert.fail(`${why}: ${seen.water.length} tiles of water, ${seen.paths.length} of path`);
      };
      /** What is in the hand is put back into the row, and another card taken. */
      const pick = async (kind) => {
        await page.tap('[data-key="hand"]');
        await page.tap(`[data-key="item-${kind}"]`);
        await page.waitForTimeout(400);
      };
      /** A line through these places of the park, in tiles. */
      const draw = async (...places) => finger(await page.evaluate((list) => list.map(([x, y]) => window['__peek']().screenOf(x, y)), places));

      // Grass for a lake of 6 by 6 with room round it; the view is pushed there with a finger before anything is chosen.
      const grid = gridOf(fresh().state, fresh().world);
      const room = Array.from({ length: 56 * 56 }, (_, i) => [4 + (i % 56), 4 + Math.floor(i / 56)])
        .filter(([x, y]) => block(x - 1, y, 8, 7).every((tile) => grid.pours(tile) && grid.free(tile)));
      const whereIs = (places) => page.evaluate((list) => list.map(([x, y]) => window['__peek']().screenOf(x, y)), places);
      const off = async ([x, y]) => {
        const [[px, py]] = await whereIs([[x + 3, y + 3]]);
        return [width / 2 - px, height * 0.4 - py];
      };
      const nearest = (await Promise.all(room.map(async (at) => [Math.hypot(...await off(at)), at]))).sort((p, q) => p[0] - q[0]);
      assert.ok(nearest.length, 'there is room for a lake');
      const [x, y] = nearest[0][1];
      for (let i = 0; i < 4; i++) {
        const [dx, dy] = await off([x, y]);
        if (Math.hypot(dx, dy) < 24) break;
        const step = (d, most) => Math.max(-most, Math.min(most, d));
        const from = [width / 2, height * 0.4];
        await finger([from, [from[0] + step(dx, width * 0.4), from[1] + step(dy, height * 0.25)]]);
        await page.waitForTimeout(1200);
      }
      if (await page.isVisible('[data-key="build"]')) await page.tap('[data-key="build"]');
      await page.tap('[data-key="tab-path"]');
      await page.waitForSelector('[data-key="item-water"]');
      await page.tap('[data-key="item-water"]');
      await page.waitForTimeout(600);

      // A round that stops short of where it began.
      await draw([x + 0.5, y + 0.5], [x + 5.5, y + 0.5], [x + 5.5, y + 5.5], [x + 0.5, y + 5.5], [x + 0.5, y + 1.7]);
      const lake = await until((s) => s.water.length >= 36, 'a round that nearly closes is a lake');
      assert.equal(lake.water.length, 36);
      // A second stroke beside it.
      await draw([x + 0.5, y + 6.5], [x + 5.5, y + 6.5]);
      await until((s) => s.water.length === 42, 'a line beside the lake makes it wider');
      // Grass in a round: an island.
      await pick('dry');
      await draw([x + 2.5, y + 2.5], [x + 3.5, y + 2.5], [x + 3.5, y + 3.5], [x + 2.5, y + 3.5], [x + 2.5, y + 2.5]);
      await until((s) => s.water.length === 38, 'grass in a round leaves an island');
      // A path across: a bridge.
      await pick('path');
      await draw([x - 0.5, y + 1.5], [x + 6.5, y + 1.5]);
      const bridged = await until((s) => block(x, y + 1, 6, 1).every((tile) => s.paths.includes(tile)), 'a path goes over the water');
      assert.equal(bridged.water.length, 38, 'the water stays under the bridge');
      // Grass takes a piece of the lake away, and Undo brings it back.
      await pick('dry');
      await draw([x + 0.5, y + 6.5], [x + 5.5, y + 6.5]);
      await until((s) => s.water.length === 32, 'grass along a shore dries what lies under it');
      await page.tap('[data-key="undo"]');
      await until((s) => s.water.length === 38, 'Undo brings the water back');
      // Tapped by mistake? Redo dries it again, and Undo brings it back once more.
      await page.tap('[data-key="redo"]');
      await until((s) => s.water.length === 32, 'Redo takes the water away again');
      await page.tap('[data-key="undo"]');
      await until((s) => s.water.length === 38, 'and Undo brings it back');
      // By keys: the marker comes up in the middle of the view, Enter begins a line and ends it, and the words are said.
      await page.tap('[data-key="hand"]');
      await page.locator('[data-key="item-water"]').press('Enter');
      for (const key of ['ArrowDown', 'Enter', ...Array(7).fill('ArrowDown'), 'Enter']) await page.keyboard.press(key);
      await until((s) => s.water.length > 38, 'arrows and Enter lay water');
      assert.match(await page.textContent('.water-said'), /water|bridge/);

      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
