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

/** Day nine, with a coaster to get on and something to eat; `coaster` is where its station stands. */
function save(coaster = /** @type {{ x: number, y: number }} */ ({})) {
  const state = newState();
  Object.assign(state, { day: 9, cart: 40, open: ['meadow', 'garden'], known: ['coaster', 'icecream'] });
  const park = createPark(state);
  for (let n = 0; n < 40 && !park.state.rides.some((ride) => ride.track); n++) {
    park.ask({ do: 'track', line: stroke(n, openTiles(park), KINDS[n % KINDS.length]) }, 0);
  }
  assert.ok(park.state.rides.some((ride) => ride.track), 'a coaster was laid');
  park.ask({ do: 'thing', kind: 'icecream', x: 28, y: 60 }, 0);
  const { x, y } = park.state.rides.find((ride) => ride.track);
  Object.assign(coaster, { x, y });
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

/** A device may take the picture of a page away, on a change of app for one, and give it back empty. */
const takePicture = (page) => page.evaluate(() => {
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
  window['__lose'] = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
  window['__lose'].loseContext();
});

/** How much of what is on the screen is as good as black, from 0 to 1. */
async function black(page) {
  const shot = (await page.screenshot()).toString('base64');
  return page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
    const picture = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const paper = new OffscreenCanvas(64, 48).getContext('2d');
    paper.drawImage(picture, 0, 0, 64, 48);
    const dots = paper.getImageData(0, 0, 64, 48).data;
    let dark = 0;
    for (let i = 0; i < dots.length; i += 4) if (dots[i] + dots[i + 1] + dots[i + 2] < 24) dark += 1;
    return dark / (dots.length / 4);
  }, shot);
}

test('a ride whose picture was lost ends in the park, and the next one is whole again', { timeout: 600_000 }, async () => {
  const server = await preview({ preview: { port: 4173, strictPort: false } });
  const station = /** @type {{ x: number, y: number }} */ ({});
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: { width: 560, height: 700 }, hasTouch: true, locale: 'en-GB' });
    await context.addInitScript(([key, text]) => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, text);
    }, [KEY, save(station)]);
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 120_000 });
    await page.tap('[data-key="play"]');
    await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 120_000 });

    const aboard = async () => {
      await page.waitForFunction(() => document.querySelector('.along:not(.along--coming)'), undefined, { timeout: 180_000 });
      // The eyes are in the seat and the train is on its way.
      await page.waitForTimeout(4000);
    };

    await page.tap('[data-key="along"]');
    await aboard();
    await takePicture(page);
    await page.waitForTimeout(500);
    await page.evaluate(() => window['__lose'].restoreContext());
    // At once, not when the round would have been over.
    await page.waitForSelector('.along', { state: 'detached', timeout: 8000 });
    assert.equal(await page.isVisible('.play'), true, 'back in the park everything is there again');
    await page.waitForTimeout(3000);
    assert.ok(await black(page) < 0.2, 'and the park is drawn');

    // Once ridden, the button on the station is gone: the coaster is chosen, and its card has it.
    const at = await page.evaluate(({ x, y }) => window['__peek']().screenOf(x + 1.5, y + 1), station);
    await page.touchscreen.tap(at[0], at[1]);
    await page.tap('[data-key="along-it"]');
    await aboard();
    assert.ok(await black(page) < 0.2, 'the next ride is drawn');
    await page.tap('[data-key="along-off"]');
    await page.waitForSelector('.along', { state: 'detached', timeout: 60_000 });
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await new Promise((done) => server.httpServer.close(() => done(undefined)));
  }
});
