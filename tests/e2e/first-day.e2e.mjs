/**
 * Day one at the size of a small phone and of a tablet, played by five children (docs/plan.md, ON): one who follows
 * Pip's hand, one who taps everywhere, one who never touches the balloon, one who drags the sun at once, and one who
 * has only a keyboard (docs/lessons.md). The clock is stepped by hand and nothing is drawn, so that a whole day takes
 * seconds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import words from '../../src/ui/play/coach-words.js';

const DAY = 1200;
const SIZES = [{ width: 375, height: 667 }, { width: 1024, height: 768 }];
const LINE = Object.fromEntries(Object.entries(words.en).filter(([, text]) => typeof text === 'string'));
const REFUSALS = new Set(Object.values(words.en.refuse));

/** In the page: frames come when they are asked for, and every one is noted. */
function byHand() {
  let now = 0;
  let queue = new Map();
  let next = 1;
  let manual = false;
  const real = performance.now.bind(performance);
  const raf = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  performance.now = () => (manual ? now : real());
  window.requestAnimationFrame = (call) => {
    if (!manual) return raf(call);
    queue.set(next, call);
    return next++;
  };
  window.cancelAnimationFrame = (id) => (manual ? queue.delete(id) : cancel(id));
  for (const gl of [window['WebGL2RenderingContext'], window['WebGLRenderingContext']].filter(Boolean)) {
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      if (gl.prototype[name]) gl.prototype[name] = () => {};
    }
  }
  const seen = { latest: 0, most: 0, said: [], twice: [], last: '' };
  let steps = 0;
  let visible = 0;
  const heard = new Set();
  // A tap on Pip asks him: what he says then may be said again.
  let asked = false;
  window.addEventListener('pointerdown', (event) => {
    if (/** @type {Element} */ (event.target).closest?.('[data-key="help"]')) asked = true;
  }, true);
  function note() {
    const peek = window['__peek']?.();
    if (!peek?.island) return;
    seen.latest = Math.max(seen.latest, peek.t);
    seen.most = Math.max(seen.most, document.querySelectorAll('[data-key^="balloon-"]').length);
    const bubble = document.querySelector('.play-say');
    const text = bubble && !bubble.closest('[hidden]') ? bubble.querySelector('p')?.textContent ?? '' : '';
    steps++;
    // The same words back within a few seconds are the same line, hidden for a moment behind something else.
    if (text && (text !== seen.last || steps - visible > 60)) {
      seen.said.push(text);
      // Another park may say the same again.
      const key = `${peek.island.n} ${text}`;
      if (heard.has(key) && !asked) seen.twice.push(text);
      heard.add(key);
      asked = false;
    }
    if (text) {
      seen.last = text;
      visible = steps;
    }
  }
  window['__seen'] = seen;
  window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
  window['__start'] = () => {
    now = real();
    manual = true;
  };
  window['__second'] = () => {
    for (let i = 0; i < 10; i++) {
      now += 100;
      const run = [...queue.values()];
      queue = new Map();
      for (const call of run) call(now);
      note();
    }
  };
}

/** Where Pip's hand points, and the way it drags; null while it is away. */
const hand = (page) => page.evaluate(() => {
  const node = /** @type {HTMLElement|null} */ (document.querySelector('.coach-hand'));
  const at = node && !node.hidden && /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(node.style.transform);
  if (!at) return null;
  const trail = /** @type {HTMLElement|null} */ (document.querySelector('.coach-trail'));
  const way = trail && trail.style.display !== 'none'
    ? trail.querySelector('polyline')?.getAttribute('points')?.split(' ').map((pair) => pair.split(',').map(Number)) : null;
  const x = Number(at[1]);
  const y = Number(at[2]);
  return { x, y, way: way ?? null, balloon: Boolean(document.elementFromPoint(x, y)?.closest('[data-key^="balloon-"]')) };
});

async function drag(page, way) {
  await page.mouse.move(way[0][0], way[0][1]);
  await page.mouse.down();
  for (const [x, y] of way.slice(1)) await page.mouse.move(x, y, { steps: 2 });
  await page.mouse.up();
}

/** Does what the hand shows. */
async function follow(page, { leaveBalloons = false } = {}) {
  const shown = await hand(page);
  if (!shown || (leaveBalloons && shown.balloon)) return;
  if (shown.way) await drag(page, shown.way.slice(0, Math.ceil(shown.way.length / 2)));
  else await page.touchscreen.tap(shown.x, shown.y);
}

/** The same with a keyboard only: Enter on the button under the hand, the marker and Enter on a place in the park. */
async function followByKeys(page) {
  const shown = await hand(page);
  if (!shown) return;
  const key = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('data-key'),
    [shown.x, shown.y]);
  if (key) {
    await page.locator(`[data-key="${key}"]`).press('Enter');
    return;
  }
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  // The marker may have stood on a ride, which Enter takes up: it is let go, or the day would wait for it.
  await page.keyboard.press('Escape');
}

/** Three fingers' worth of taps anywhere at all, always the same ones. */
function everywhere(size) {
  let value = 4711;
  const below = (n) => {
    value = (value * 48_271) % 2_147_483_647;
    return value % n;
  };
  return async (page) => {
    for (let i = 0; i < 3; i++) await page.touchscreen.tap(below(size.width), below(size.height));
    // Who went home comes straight back.
    if (await page.locator('[data-key="play"]:visible').count()) await page.tap('[data-key="play"]');
  };
}

/** The hand has been and gone; a tap on nothing, up in the clouds, brings it back (docs/lessons.md). */
async function tapsNothing(page, second, size) {
  for (let s = 0; s < 11; s++) await second();
  assert.equal(await hand(page), null, 'the hand goes away again');
  await page.touchscreen.tap(size.width / 2, 120);
  await second();
  assert.ok(await hand(page), 'and a tap on nothing brings it back');
}

const CHILDREN = {
  follows: (size) => ({ start: (page, second) => tapsNothing(page, second, size), act: follow }),
  taps: (size) => ({ act: everywhere(size) }),
  leaves: () => ({ act: (page) => follow(page, { leaveBalloons: true }) }),
  keys: () => ({ keys: true, act: followByKeys }),
  drags: () => ({
    async start(page) {
      const arc = await page.locator('[data-key="sun"]').boundingBox();
      const y = arc.y + arc.height / 2;
      await drag(page, [[arc.x + 4, y], [arc.x + arc.width / 2, y], [arc.x + arc.width + 20, y]]);
    },
    act: follow,
  }),
};

/** Plays day one until the evening, a look and an act every second of the game. */
async function day(browser, url, size, kind) {
  const context = await browser.newContext({ viewport: size, hasTouch: true, locale: 'en-GB' });
  try {
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    await page.addInitScript(byHand);
    await page.goto(url);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    const child = CHILDREN[kind](size);
    if (child.keys) await page.locator('[data-key="play"]').press('Enter');
    else await page.tap('[data-key="play"]');
    await page.waitForFunction(() => window['__peek']().ready);
    await page.evaluate(() => window['__start']());
    const second = async () => {
      await page.evaluate(() => window['__second']());
      // The day is worked out beside the page: let it answer.
      await new Promise((done) => setTimeout(done, 5));
    };
    await second();
    await child.start?.(page, second);
    for (let s = 0; s < 1500; s++) {
      await second();
      if (await page.evaluate((end) => window['__seen'].latest >= end, DAY)) break;
      await child.act(page);
    }
    for (let s = 0; s < 3; s++) await second();
    const seen = await page.evaluate(() => window['__seen']);
    return { ...seen, problems };
  } finally {
    await context.close();
  }
}

/** The names of the coach's lines, in the order they came; words of other parts of the game are left out. */
const names = (said) => said.map((text) => Object.keys(LINE).find((name) => LINE[name] === text)).filter(Boolean);

for (const size of SIZES) {
  test(`day one at ${size.width}x${size.height}: five children reach the evening, and no line comes twice`, { timeout: 600_000 }, async (t) => {
    const server = await preview({ preview: { port: 4180, strictPort: false } });
    const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
    try {
      for (const kind of Object.keys(CHILDREN)) {
        await t.test(`the child that ${kind}`, async () => {
          const seen = await day(browser, server.resolvedUrls.local[0], size, kind);
          const lines = names(seen.said);
          assert.ok(seen.latest >= DAY, `the evening is reached, not only tick ${Math.round(seen.latest)}: ${lines}`);
          const twice = seen.twice.filter((text) => !REFUSALS.has(text));
          assert.deepEqual(twice, [], `${lines}`);
          assert.ok(seen.most <= 1, `one balloon at most, not ${seen.most}`);
          if (kind === 'follows' || kind === 'drags' || kind === 'keys') {
            const story = lines.filter((name) => ['welcome', 'balloon', 'hungry', 'stall', 'evening'].includes(name));
            assert.deepEqual(story, ['welcome', 'balloon', 'hungry', 'stall', 'evening']);
          }
          if (kind === 'leaves') {
            assert.equal(seen.most, 1);
            assert.ok(lines.includes('balloon') && !lines.includes('hungry') && !lines.includes('stall'), `${lines}`);
          }
          assert.deepEqual(seen.problems, []);
        });
      }
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
