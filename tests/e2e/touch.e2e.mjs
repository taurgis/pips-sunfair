/**
 * What a child's hands do by the way, in a real browser with real touches: two fingers on two buttons, and whatever
 * else must not leave the screen stuck or swallow a tap.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';
import { onATablet } from 'pips-engine/testing/browser/game.mjs';

const SIZES = [{ width: 375, height: 667 }, { width: 667, height: 375 }, { width: 1024, height: 768 }];

/** Two fingers that land at `a` and `b` and move apart. */
async function spread(page, touch, a, b) {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [u, v] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
  await touch('touchStart', [a]);
  await touch('touchStart', [a, b]);
  for (let step = 1; step <= 10; step++) {
    const by = step * 12;
    await touch('touchMove', [[a[0] - u * by, a[1] - v * by], [b[0] + u * by, b[1] + v * by]]);
    await page.waitForTimeout(30);
  }
  await touch('touchEnd', []);
  await page.waitForTimeout(400);
}

const KEY = 'pip-sunfair.v1';
/** The lightest picture, and nothing else chosen yet. */
const NEW = exportSave(sanitize({ locale: 'en', quality: 'low' }));

/** A save of day nine with one ride, the sun so many ticks before the end of the day. */
function lateDay(before, settings = {}) {
  const state = newState();
  state.day = 9;
  const park = createPark(state);
  assert.ok(park.ask({ do: 'ride', kind: 'carousel', x: 40, y: 44 }, 0).ok);
  return exportSave(sanitize({ locale: 'en', quality: 'low', ...settings, islands: [{ park: packPark(park.state), sun: 1200 - before }] }));
}

/**
 * Nothing is drawn: a machine without a graphics chip takes half a minute to draw a park the first time, and these tests
 * are about fingers, which meet the buttons and the canvas whether there is a picture in it or not. Runs in the page.
 */
function blind() {
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    window.WebGL2RenderingContext.prototype[name] = () => {};
  }
}

/** The built game in a browser with fingers, at the start screen, or on the park with `play`. */
async function game(size, port, run, { play = true, save = NEW, before = null } = {}) {
  const server = await preview({ preview: { port, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const context = await browser.newContext({ viewport: size, hasTouch: true, isMobile: true, locale: 'en-GB' });
    await onATablet(context);
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.addInitScript(([key, text]) => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, text);
    }, [KEY, save]);
    await page.addInitScript(blind);
    if (before) await page.addInitScript(before);
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    if (play) {
      await page.tap('[data-key="play"]');
      // Room for a runner that is busy with the other test files.
      await page.waitForFunction(() => window['__peek']().ready, undefined, { timeout: 90_000 });
    }
    const session = await context.newCDPSession(page);
    const touch = (type, points) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
    const middle = async (key) => {
      const box = await page.locator(`[data-key="${key}"]`).boundingBox();
      assert.ok(box, `${key} is on the screen`);
      return /** @type {[number, number]} */ ([box.x + box.width / 2, box.y + box.height / 2]);
    };
    await run({ page, touch, middle });
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
}

test('two fingers on two buttons do not zoom the page', { timeout: 180_000 }, async () => {
  await game(SIZES[0], 4197, async ({ page, touch, middle }) => {
    for (const size of SIZES) {
      await page.setViewportSize(size);
      for (const [one, two] of [['item-carousel', 'item-teacups'], ['home', 'run'], ['tray-close', 'item-carousel']]) {
        await spread(page, touch, await middle(one), await middle(two));
        assert.equal(await page.evaluate(() => window.visualViewport.scale), 1, `${one} and ${two} at ${size.width}x${size.height}`);
      }
    }
    // Safari on iOS has events of its own for a pinch, which it keeps to even where `touch-action` says no.
    const stopped = await page.evaluate(() => ['gesturestart', 'gesturechange'].map((type) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      document.querySelector('[data-key="home"]')?.dispatchEvent(event);
      return event.defaultPrevented;
    }));
    assert.deepEqual(stopped, [true, true]);
  });
});

test('nor on the start screen and in the settings: a page that was zoomed there would stay so in the park', { timeout: 120_000 }, async () => {
  await game(SIZES[0], 4201, async ({ page, touch, middle }) => {
    const scale = () => page.evaluate(() => window.visualViewport.scale);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await spread(page, touch, await middle('play'), await middle('settings'));
      assert.equal(await scale(), 1, `the start screen at ${size.width}x${size.height}`);
      await page.tap('[data-key="settings"]');
      const card = page.locator('.modal-card').last();
      await card.waitFor();
      const box = await card.boundingBox();
      assert.ok(box);
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await spread(page, touch, [x - 30, y], [x + 30, y]);
      assert.equal(await scale(), 1, `the settings at ${size.width}x${size.height}`);
      await page.keyboard.press('Escape');
      await card.waitFor({ state: 'detached' });
    }
  }, { play: false });
});

test('the settings and the grown-ups corner still scroll with one finger', { timeout: 90_000 }, async () => {
  await game({ width: 568, height: 320 }, 4198, async ({ page, touch }) => {
    await page.tap('[data-key="settings"]');
    const card = page.locator('.modal-card').last();
    await card.waitFor();
    assert.ok(await card.evaluate((node) => node.scrollHeight > node.clientHeight), 'there is more than fits');
    const box = await card.boundingBox();
    assert.ok(box);
    const x = box.x + box.width / 2;
    await touch('touchStart', [[x, box.y + box.height - 20]]);
    for (let step = 1; step <= 8; step++) await touch('touchMove', [[x, box.y + box.height - 20 - step * 20]]);
    await touch('touchEnd', []);
    await page.waitForTimeout(500);
    assert.ok(await card.evaluate((node) => node.scrollTop > 0), 'it scrolled');
  }, { play: false });
});

test('the evening card that comes under a finger hears neither it nor the next tap', { timeout: 180_000 }, async () => {
  await game({ width: 375, height: 667 }, 4199, async ({ page, touch, middle }) => {
    const card = page.locator('.play-evening');
    const build = await middle('build');
    // A finger on its way to Build, down while the day still runs and lifted where the card has come.
    assert.equal(await card.isVisible(), false, 'the day has not ended yet');
    await touch('touchStart', [build]);
    await page.waitForSelector('.play-evening:not([hidden])', { timeout: 60_000 });
    const [stop, letter] = [await middle('evening-home'), await middle('letter-plain')];
    await touch('touchEnd', []);
    // And six quick taps as it comes, on its two ways out.
    for (let tap = 0; tap < 6; tap++) await page.touchscreen.tap(...(tap % 2 ? letter : stop));
    // Its moment is over, but the finger has not rested yet: the next tap does nothing either.
    await page.evaluate(() => window['__wake']());
    await page.touchscreen.tap(...letter);
    await page.waitForTimeout(100);
    assert.equal(await card.isVisible(), true, 'still the same evening');
    assert.ok(await page.evaluate(() => window['__peek']().t >= 1200), 'no new morning');
    assert.equal(await page.isVisible('[data-key="play"]'), false, 'not on the start screen');

    await page.waitForFunction(() => !document.querySelector('.play-evening [data-settling]'));
    await page.touchscreen.tap(...stop);
    await page.waitForSelector('[data-key="play"]');
  }, {
    save: lateDay(8),
    // The wait of the card is held until the test ends it: on a busy machine 0.6 s are gone before a tap arrives.
    before: () => {
      const later = window.setTimeout.bind(window);
      const held = [];
      window['__wake'] = () => held.splice(0).forEach((run) => run());
      window.setTimeout = /** @type {any} */ ((run, ms, ...rest) => (ms === 600 ? held.push(() => run(...rest)) : later(run, ms, ...rest)));
    },
  });
});

test('after the first ride, Turn, Move and Take away lie free of Pip’s words', { timeout: 180_000 }, async () => {
  // Tiles where the carousel fits, near the middle and a little low, where a child taps first.
  for (const [size, x, y] of [[{ width: 375, height: 667 }, 27.5, 59], [{ width: 1024, height: 768 }, 35.5, 53]]) {
    await game(size, 4200, async ({ page }) => {
      await page.tap('[data-key="item-carousel"]');
      // There his words come over the buttons.
      await page.touchscreen.tap(...await page.evaluate(([a, b]) => window['__peek']().screenOf(a, b), [x, y]));
      await page.waitForSelector('.mark-tool');
      await page.waitForSelector('.play-say:not([hidden])');
      await page.waitForTimeout(1000);
      const covered = await page.evaluate(() => [...document.querySelectorAll('.mark-tool')].filter((button) => {
        const box = button.getBoundingClientRect();
        return [[0.5, 0.5], [0.15, 0.2], [0.85, 0.2], [0.15, 0.8], [0.85, 0.8]]
          .some(([u, v]) => !button.contains(document.elementFromPoint(box.x + box.width * u, box.y + box.height * v)));
      }).map((button) => button.textContent));
      assert.deepEqual(covered, [], `${size.width}x${size.height}`);
    });
  }
});

test('a photo takes no tap with it, and the park still moves under the card of a visit to it', { timeout: 120_000 }, async () => {
  await game({ width: 375, height: 667 }, 4202, async ({ page, middle }) => {
    // While the white of the flash is there, a finger on Home still finds Home. It is gone in 0.4 s: asked as it comes.
    await page.evaluate(() => {
      window['__under'] = new Promise((done) => new MutationObserver((_changes, watch) => {
        if (!document.querySelector('.album-flash')) return;
        watch.disconnect();
        const box = document.querySelector('[data-key="home"]').getBoundingClientRect();
        done(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('[data-key]')?.getAttribute('data-key'));
      }).observe(document.body, { childList: true, subtree: true }));
    });
    await page.touchscreen.tap(...await middle('photo'));
    assert.equal(await page.evaluate(() => window['__under']), 'home');

    await page.tap('[data-key="pack"]');
    await page.tap('[data-key="album"]');
    await page.locator('.album-photo img').first().tap();
    await page.tap('[data-key="album-go"]');
    await page.waitForSelector('.album-past');
    assert.equal(await page.evaluate(() => document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)?.id), 'scene');
  }, { save: lateDay(600) });
});

test('for a left hand, on a phone on its side, the buttons change sides and Pip’s words keep off them', { timeout: 120_000 }, async () => {
  await game({ width: 667, height: 375 }, 4203, async ({ page }) => {
    await page.tap('[data-key="help"]');
    await page.waitForSelector('.play-say:not([hidden])');
    const [left, over] = await page.evaluate(() => {
      const box = (name) => document.querySelector(name).getBoundingClientRect();
      const say = box('.play-say');
      const buttons = [...document.querySelectorAll('.play-side .btn, .play-build, .play-held, .play-tray, .play-pip')]
        .filter((node) => node.getBoundingClientRect().width);
      const meets = (b) => b.left < say.right && b.right > say.left && b.top < say.bottom && b.bottom > say.top;
      return [['.play-side', '.play-build, .play-held'].map((name) => box(name).right < window.innerWidth / 2),
        buttons.filter((node) => meets(node.getBoundingClientRect())).map((node) => node.getAttribute('data-key'))];
    });
    assert.deepEqual(left, [true, true], 'the column and Build are on the left');
    assert.deepEqual(over, [], 'the words lie on no button');
  }, { save: lateDay(900, { leftHanded: true }) });
});
