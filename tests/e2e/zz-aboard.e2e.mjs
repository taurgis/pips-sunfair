/**
 * Getting on without a black flash. The ride readies its programs by drawing with each once, and none of that may go to
 * the screen: a frame in which the park is not drawn too would be shown, black. So every drawing to the screen is noted,
 * with its program, while somebody is followed and while a ride is made ready after a tap: only the park's own may be there.
 *
 * Its name sorts last on purpose (zones.e2e.mjs says why).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';
import { openTiles } from '../../tools/coaster/parks.mjs';
import { KINDS, stroke } from '../../tools/coaster/strokes.mjs';

const KEY = 'pip-sunfair.v1';

/** Day nine, with a coaster to get on and something to eat. */
function save() {
  const state = newState();
  Object.assign(state, { day: 9, cart: 40, open: ['meadow', 'garden'], known: ['coaster', 'icecream'] });
  const park = createPark(state);
  for (let n = 0; n < 40 && !park.state.rides.some((ride) => ride.track); n++) {
    park.ask({ do: 'track', line: stroke(n, openTiles(park), KINDS[n % KINDS.length]) }, 0);
  }
  assert.ok(park.state.rides.some((ride) => ride.track), 'a coaster was laid');
  park.ask({ do: 'thing', kind: 'icecream', x: 28, y: 60 }, 0);
  return exportSave(sanitize({ locale: 'en', quality: 'low', islands: [{ park: packPark(park.state) }] }));
}

/** In the page: notes for every drawing which program it was, and whether it went to the screen. */
function watchScreen() {
  const names = new WeakMap();
  const bound = new WeakMap();
  const seen = { drawn: new Set(), screen: new Set(), coming: new Set(), last: 0 };
  window['__draws'] = seen;
  const of = (gl) => bound.get(gl) ?? bound.set(gl, { frame: null, program: 0 }).get(gl);
  const proto = /** @type {any} */ (window['WebGL2RenderingContext'].prototype);
  const { bindFramebuffer, useProgram } = proto;
  proto.bindFramebuffer = function bind(target, frame) {
    if (target !== this.READ_FRAMEBUFFER) of(this).frame = frame;
    return bindFramebuffer.call(this, target, frame);
  };
  let count = 0;
  proto.useProgram = function use(program) {
    if (program && !names.has(program)) names.set(program, ++count);
    of(this).program = program ? names.get(program) : 0;
    return useProgram.call(this, program);
  };
  for (const name of ['drawArrays', 'drawArraysInstanced']) {
    const draw = proto[name];
    proto[name] = function watched(...args) {
      const { frame, program } = of(this);
      if (!seen.drawn.has(program)) seen.last = performance.now();
      seen.drawn.add(program);
      if (!frame) {
        seen.screen.add(program);
        if (document.querySelector('.along--coming')) seen.coming.add(program);
      }
      return draw.apply(this, args);
    };
  }
}

/** Where the visitors are on the screen; a tap meant for one lands on its body, above its feet. */
const visitors = () => {
  const peek = window['__peek']();
  return Array.from({ length: 60 }, (_, n) => peek.spotOf(n)).filter(Boolean).map((spot) => {
    const [x, y] = peek.screenOf(...spot);
    return [x, y - 8];
  }).filter(([x, y]) => x > 90 && x < innerWidth - 90 && y > 150 && y < innerHeight - 200
    && document.elementFromPoint(x, y)?.tagName === 'CANVAS');
};

/** What drew, and what of it to the screen, since the park was quiet. */
const sinceQuiet = (page) => page.evaluate(() => {
  const { drawn, screen, coming, park } = /** @type {any} */ (window['__draws']);
  const strangers = (set) => [...set].filter((program) => !park.drawn.has(program));
  return { readied: strangers(drawn).length, shown: [...screen].filter((program) => !park.screen.has(program)), coming: [...coming], park: [...park.screen] };
});

test('nothing that readies a ride is drawn to the screen', { timeout: 600_000 }, async () => {
  const server = await preview({ preview: { port: 4172, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, locale: 'en-GB' });
    await context.addInitScript(([key, text]) => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, text);
    }, [KEY, save()]);
    await context.addInitScript(watchScreen);
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));

    const open = async () => {
      await page.goto(server.resolvedUrls.local[0]);
      await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 120_000 });
      await page.tap('[data-key="play"]');
      await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 120_000 });
      // Some seconds of the park alone say which programs are its own.
      await page.waitForTimeout(3000);
      await page.evaluate(() => {
        const seen = /** @type {any} */ (window['__draws']);
        seen.park = { drawn: new Set(seen.drawn), screen: new Set(seen.screen) };
      });
    };
    /** Readying is over when no program has drawn for the first time for a while. */
    const readied = () => page.waitForFunction(() => {
      const seen = /** @type {any} */ (window['__draws']);
      return [...seen.drawn].some((program) => !seen.park.drawn.has(program)) && performance.now() - seen.last > 6000;
    }, undefined, { timeout: 180_000, polling: 500 });

    // While walking along with somebody the ride is made ready.
    await open();
    await page.focus('.play-range');
    for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');
    await page.waitForFunction(visitors, undefined, { timeout: 60_000 });
    await page.waitForFunction(() => window['__peek']().spotOf(0) !== undefined);
    // One after the other: who stands at the ride is behind it, and a tap there picks the ride.
    for (let n = 0; n < 30 && !await page.isVisible('.play-guest'); n++) {
      const spots = await page.evaluate(visitors);
      if (spots.length) await page.touchscreen.tap(...spots[n % spots.length]);
      await page.waitForTimeout(500);
    }
    await page.tap('[data-key="follow"]');
    await readied();
    const walking = await sinceQuiet(page);
    assert.ok(walking.readied > 0, 'the programs of the ride were readied while walking along');
    assert.deepEqual(walking.shown, [], 'none of them drew to the screen');

    // And after a tap on the button, with nothing made ready before.
    await open();
    await page.tap('[data-key="along"]');
    assert.equal(await page.isVisible('.play'), false, 'from the tap on only the cross is left');
    assert.equal(await page.isVisible('[data-key="along-off"]'), true);
    await page.waitForFunction(() => !document.querySelector('.along--coming'), undefined, { timeout: 180_000 });
    const tapped = await sinceQuiet(page);
    assert.ok(tapped.readied > 0, 'the programs of the ride were readied after the tap');
    assert.ok(tapped.coming.length > 0, 'the park was drawn meanwhile');
    assert.deepEqual(tapped.coming.filter((program) => !tapped.park.includes(program)), [], 'and nothing else went to the screen');

    await page.tap('[data-key="along-off"]');
    await page.waitForSelector('.along', { state: 'detached', timeout: 60_000 });
    assert.equal(await page.isVisible('.play'), true, 'back in the park everything is there again');
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await new Promise((done) => server.httpServer.close(() => done(undefined)));
  }
});
