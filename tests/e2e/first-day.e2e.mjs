/**
 * Day one at the size of a small phone and of a tablet, played by seven children (docs/plan.md, ON and EX2): one who
 * follows Pip's hand, one who does so from the first second and is timed, one who taps everywhere, one who never touches
 * the balloon, one who drags the sun at once, one who has only a keyboard (docs/lessons.md), and one who taps the arrows
 * whenever it can. The clock is stepped by hand and nothing is drawn, so that a whole day takes seconds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import words from '../../src/ui/play/coach-words.js';
import { byHand, drag, follow, hand } from './by-hand.mjs';

const DAY = 1200;
const SIZES = [{ width: 375, height: 667 }, { width: 1024, height: 768 }];
const LINE = Object.fromEntries(Object.entries(words.en).filter(([, text]) => typeof text === 'string'));
const REFUSALS = new Set(Object.values(words.en.refuse));

/** Round the first place, a tile at a time and wider as it goes: for a marker that stands where nothing fits. */
const ON = ['Left', 'Down', 'Right', 'Right', 'Up', 'Up', 'Left', 'Left', 'Left', 'Down', 'Down', 'Down', 'Right', 'Right', 'Right', 'Right'];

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
  // What does not fit stays red under the marker: it walks on until the place shows green.
  for (let i = 0; i < 80 && await page.locator('.mark-lot--full').count(); i++) await page.keyboard.press(`Arrow${ON[i % ON.length]}`);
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
    // Who went home comes straight back. Where the button is, is asked and tapped as a child does it: the start screen
    // may go in between, when one of the taps above was on Play already, and waiting for the button would then fail.
    const at = await page.evaluate(() => {
      const box = document.querySelector('[data-key="play"]')?.getBoundingClientRect();
      return box?.width ? [box.x + box.width / 2, box.y + box.height / 2] : null;
    });
    if (at) await page.touchscreen.tap(at[0], at[1]);
  };
}

/** The hand has been and gone; a tap on nothing, up in the clouds, brings it back (docs/lessons.md). */
async function tapsNothing(page, second, size) {
  // Pip says first who they are: the hand comes after that.
  for (let s = 0; s < 30 && !await hand(page); s++) await second();
  assert.ok(await hand(page), 'the hand comes after the start');
  for (let s = 0; s < 11; s++) await second();
  assert.equal(await hand(page), null, 'the hand goes away again');
  await page.touchscreen.tap(size.width / 2, 120);
  await second();
  assert.ok(await hand(page), 'and a tap on nothing brings it back');
}

const CHILDREN = {
  follows: (size) => ({ start: (page, second) => tapsNothing(page, second, size), act: follow }),
  heeds: () => ({ timed: watch(), act: follow }),
  hurries: () => ({ act: hurries }),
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

/** The arrows are there and the day does not hurry: this child makes it hurry, and does what the hand shows besides. */
async function hurries(page) {
  const fast = await page.evaluate(() => {
    const node = /** @type {HTMLElement|null} */ (document.querySelector('[data-key="fast"]'));
    const box = node?.getAttribute('aria-pressed') !== 'true' && node?.getBoundingClientRect();
    return box && box.width ? [box.x + box.width / 2, box.y + box.height / 2] : null;
  });
  if (fast) await page.touchscreen.tap(fast[0], fast[1]);
  await follow(page);
}

/** What the hand points at, by name: a button, a balloon or a place in the park; '' while it is away. */
async function pointed(page) {
  const shown = await hand(page);
  if (!shown) return '';
  return page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button, [data-key]')?.getAttribute('data-key') ?? 'park',
    [shown.x, shown.y]);
}

/**
 * For the child that is timed: after how many seconds the first ride stood and the balloon hung, and the longest time
 * without a new line, a new hand or something to do, until the sun was dragged (docs/explaining.md, EX2).
 */
function watch() {
  const times = { ride: 0, balloon: 0, quiet: 0, dragged: false };
  let still = 0;
  let second = 0;
  let line = 0;
  let last = '';
  return {
    times,
    async look(page) {
      second++;
      const now = await page.evaluate(() => ({
        rides: window['__peek']().rides, balloons: document.querySelectorAll('[data-key^="balloon-"]:not([hidden])').length,
        said: window['__seen'].said,
      }));
      if (now.rides && !times.ride) times.ride = second;
      if (now.balloons && !times.balloon) times.balloon = second;
      const at = await pointed(page);
      still = now.said.length > line || (at && at !== last) ? 0 : still + 1;
      line = now.said.length;
      if (at) last = at;
      if (!times.dragged) times.quiet = Math.max(times.quiet, still);
      // The hand drags the sun, and this child does it at once.
      const shown = await hand(page);
      if (shown?.way && now.said.includes(LINE.sun)) times.dragged = true;
    },
  };
}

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
    await child.timed?.look(page);
    await child.start?.(page, second);
    for (let s = 0; s < 1500; s++) {
      await second();
      await child.timed?.look(page);
      if (await page.evaluate((end) => window['__seen'].latest >= end, DAY)) break;
      await child.act(page);
    }
    // The evening's second beat comes a moment after its first.
    for (let s = 0; s < 8; s++) await second();
    const seen = await page.evaluate(() => window['__seen']);
    return { ...seen, problems, times: child.timed?.times };
  } finally {
    await context.close();
  }
}

/** The names of the coach's lines, in the order they came; words of other parts of the game are left out. */
const names = (said) => said.map((text) => Object.keys(LINE).find((name) => LINE[name] === text)).filter(Boolean);

for (const size of SIZES) {
  test(`day one at ${size.width}x${size.height}: seven children reach the evening, and no line comes twice`, { timeout: 600_000 }, async (t) => {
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
          if (['follows', 'heeds', 'drags', 'keys'].includes(kind)) {
            const story = lines.filter((name) => ['welcome', 'balloon', 'back', 'hungry', 'stall', 'evening', 'clouds'].includes(name));
            assert.deepEqual(story, ['welcome', 'balloon', 'back', 'hungry', 'stall', 'evening', 'clouds'], `${lines}`);
            assert.equal(lines[0], 'hello', `${lines}`);
            // Who drags the sun first skips the start with that.
            assert.equal(lines.includes('gate'), kind !== 'drags', `${lines}`);
            // Who only does what the hand shows has put all three rides down by the evening.
            assert.equal(seen.rides, 3, `${lines}`);
          }
          if (kind === 'leaves') {
            assert.equal(seen.most, 1);
            assert.ok(lines.includes('balloon') && !lines.includes('hungry') && !lines.includes('stall'), `${lines}`);
          }
          if (seen.times) {
            t.diagnostic(`${size.width}: ride after ${seen.times.ride} s, balloon after ${seen.times.balloon} s, longest quiet ${seen.times.quiet} s`);
            assert.ok(seen.times.ride <= 20, `the first ride within 20 seconds, not ${seen.times.ride}: ${lines}`);
            assert.ok(seen.times.balloon <= 60, `the balloon within 60 seconds, not ${seen.times.balloon}: ${lines}`);
            assert.ok(seen.times.dragged, `the sun is dragged: ${lines}`);
            assert.ok(seen.times.quiet < 30, `never 30 seconds without anything new, not ${seen.times.quiet}: ${lines}`);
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
