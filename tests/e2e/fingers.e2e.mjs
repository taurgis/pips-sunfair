/**
 * Building in a real browser, at the size of a small phone and of a tablet: by touch, by mouse and by keyboard,
 * while the day runs, when a new day is asked for after every step, and before it has run. The tabs of green, paths
 * and coasters come later in the game, so the test shows their buttons itself, and it starts from a park in which
 * a coaster is known already.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark, readPark } from '../../src/core/park/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';

const SIZES = [{ width: 375, height: 667, port: 4181 }, { width: 1024, height: 768, port: 4182 }];
const KEY = 'pip-sunfair.v1';

/**
 * A save of the first day in which the coaster is known, so that its tab can be tried, and with a ride out of the
 * way, right of the avenue, so that there is a friend for a stall.
 */
function save() {
  const state = newState();
  state.known.push('coaster');
  const park = createPark(state);
  assert.ok(park.ask({ do: 'ride', kind: 'carousel', x: 40, y: 44 }, 0).ok);
  // The lightest picture: a browser without a graphics chip draws the park slowly, and fingers are what is tested.
  return exportSave(sanitize({ locale: 'en', quality: 'low', islands: [{ park: packPark(park.state) }] }));
}

async function fingers(context, page) {
  const session = await context.newCDPSession(page);
  const send = (type, points) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  });
  /** One finger along the points. */
  const stroke = async (...points) => {
    await send('touchStart', [points[0]]);
    for (let p = 1; p < points.length; p++) {
      const [from, to] = [points[p - 1], points[p]];
      for (let i = 1; i <= 8; i++) await send('touchMove', [[from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8]]);
    }
    await send('touchEnd', []);
  };
  return {
    stroke,
    /** A finger that slides at once: on a busy machine a move that waits for the landing comes so late that it is a long press. */
    async slide([x, y], to) {
      const on = (i) => send('touchMove', [[x + ((to[0] - x) * i) / 8, y + ((to[1] - y) * i) / 8]]);
      await Promise.all([send('touchStart', [[x, y]]), on(3)]);
      for (let i = 4; i <= 8; i++) await on(i);
      await send('touchEnd', []);
    },
    async long(at) {
      await send('touchStart', [at]);
      await page.waitForTimeout(800);
      await send('touchEnd', []);
    },
    /** Two fingers that spread; slow ones wait after each of the two landed. */
    async pinch([x, y], slow = 0) {
      await send('touchStart', [[x - 30, y]]);
      await page.waitForTimeout(slow);
      await send('touchStart', [[x - 30, y], [x + 30, y]]);
      await page.waitForTimeout(slow);
      for (let i = 1; i <= 6; i++) await send('touchMove', [[x - 30 - i * 8, y], [x + 30 + i * 8, y]]);
      await send('touchEnd', []);
    },
  };
}

/**
 * A spot on the ride round this point where no animal stands: a tap on an animal is for the animal, and how far the
 * day has come by now hangs on how fast the machine is. Runs in the page.
 */
function noAnimal([x, y]) {
  const peek = window['__peek']();
  const walking = [];
  for (let n = 0; n < 500; n++) {
    const at = peek.spotOf(n);
    if (at && at[2] < 0.1) walking.push(peek.screenOf(at[0], at[1]));
  }
  const spots = [[0, 0], [0, -30], [30, -15], [-30, -15], [0, -60], [45, 0], [-45, 0]].map(([a, b]) => [x + a, y + b]);
  return spots.find(([a, b]) => walking.every(([u, v]) => Math.hypot(u - a, v - b) > 32)) ?? [x, y];
}

/** Where this tile is on the screen. @returns {Promise<[number, number]>} */
const onScreen = (page, x, y) => page.evaluate(([a, b]) => window['__peek']().screenOf(a, b), [x, y]);

/** The game in a browser of this size, on the park that is played, with what the test asks of it. */
async function play({ width, height, port }, run) {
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
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    await page.tap('[data-key="play"]');
    await page.waitForFunction(() => window['__peek']().ready);

    const saved = () => page.evaluate((key) => JSON.parse(window.localStorage.getItem(key)).data.islands[0].park, KEY);
    /** How many stand there now. What was taken away by day stays in the park as the past. */
    const standing = async () => {
      const park = readPark(await saved());
      assert.ok(park, 'the saved park can be read back');
      const now = (list) => list.filter((stay) => stay.until === undefined).length;
      return { rides: now(park.rides), things: now(park.things), paths: now([...park.paths.values()]) };
    };
    const until = async (what, good, why) => {
      for (let i = 0; i < 50 && !good((await standing())[what]); i++) await page.waitForTimeout(100);
      const is = (await standing())[what];
      assert.ok(good(is), `${why}: ${what} is ${is}`);
    };
    /** Opens a tab; one that the game does not show yet is shown by the test. */
    const tab = async (name, how = 'tap') => {
      const key = `[data-key="tab-${name}"]`;
      const button = page.locator(key);
      if (await button.getAttribute('aria-pressed') !== 'true' || !(await button.isVisible())) {
        // To the row of the kinds first, from wherever the bottom of the screen is.
        for (const way of ['[data-key="drop"]', '[data-key="build"]', '.play-tab--back']) {
          if (await page.isVisible(way)) await page.click(way);
        }
        await button.evaluate((node) => { /** @type {HTMLElement} */ (node).hidden = false; });
        // The kind comes where the finger just was: a quick second tap there would be dropped (ui/base/ghost-taps.js).
        await page.waitForTimeout(500);
        if (how === 'press') await button.press('Enter');
        else await button[how]();
      }
      // The click of a tap comes a moment after the finger; a tab that the game does not show yet hides again.
      await page.waitForSelector(`${key}[aria-pressed="true"]`, { state: 'attached' });
      // What the tab opens lies where the finger just was as well: on a quick machine that tap would be dropped too.
      await page.waitForTimeout(500);
    };
    await run({
      page, saved, standing, until, tab,
      at: (fx, fy) => /** @type {[number, number]} */ ([Math.round(width * fx), Math.round(height * fy)]),
      touch: await fingers(context, page),
      count: (what, n) => until(what, (is) => is === n, `${n} wanted`),
    });
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
}

for (const size of SIZES) {
  const name = `${size.width}x${size.height}`;

  // Two to three and a half minutes on a runner without a graphics chip, and over five on a slow one: the limit is wide.
  test(`every tab builds by touch, by mouse and by keyboard at ${name}`, { timeout: 600_000 }, async () => {
    await play(size, async ({ page, standing, until, tab, at, touch }) => {
      // Grass where the teacups, a stall and a tulip fit: what does not fit stays red and is not put down. Where it is
      // on the screen is asked each time, for a line drawn near the edge slides the park along.
      const grass = () => onScreen(page, 26.5, 43.5);
      const line = [at(0.2, 0.44), at(0.42, 0.6)];
      // A coaster comes where its line is or not at all: its line is drawn on grass that has room for it.
      const round = () => Promise.all(Array.from({ length: 9 }, (_, i) => onScreen(page, 26 + 3.5 * Math.cos(i * Math.PI / 4),
        46 + 3.5 * Math.sin(i * Math.PI / 4))));
      const keys = async (...names) => {
        for (const key of names) await page.keyboard.press(key);
      };
      // The marker comes up on the tile in the middle of the view, which follows it: from there to the same grass.
      const toGrass = async (row) => {
        const [x, y] = await page.evaluate(() => {
          const { screenOf } = window['__peek']();
          const [o, a, b] = [screenOf(0, 0), screenOf(1, 0), screenOf(0, 1)];
          const [ux, uy, vx, vy] = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]];
          const [dx, dy] = [window.innerWidth / 2 - o[0], window.innerHeight / 2 - o[1]];
          const det = ux * vy - vx * uy;
          return [Math.floor((dx * vy - vx * dy) / det), Math.floor((ux * dy - dx * uy) / det)];
        });
        const walk = (by, less, more) => Array(Math.abs(by)).fill(by < 0 ? less : more);
        // A path starts two tiles up from there, where it has room to run; a coaster where it has room to stand.
        const [to, down] = row.from ?? [26, row.item ? 43 : 41];
        await keys('ArrowDown', ...walk(to - x, 'ArrowLeft', 'ArrowRight'), ...walk(down - y, 'ArrowUp', 'ArrowDown'));
      };
      const tabs = [
        { tab: 'rides', item: 'teacups', counts: 'rides', finger: async () => touch.stroke(await grass()), keys: ['Enter'] },
        { tab: 'stalls', item: 'icecream', counts: 'things', finger: async () => touch.stroke(await grass()), keys: ['Enter'] },
        { tab: 'green', item: 'tulip', counts: 'things', finger: async () => touch.stroke(await grass()), keys: ['Enter'] },
        { tab: 'path', counts: 'paths', finger: () => touch.stroke(...line), mouse: line, keys: ['Enter', ...Array(5).fill('ArrowDown'), 'Enter'] },
        {
          tab: 'track', counts: 'rides', finger: async () => touch.stroke(...await round()), mouse: round, from: [28, 46],
          keys: ['Enter', ...Array(5).fill('ArrowLeft'), ...Array(4).fill('ArrowDown'), ...Array(5).fill('ArrowRight'), 'Enter'],
        },
      ];
      const ways = {
        async touch(row) {
          await tab(row.tab);
          if (row.item) await page.tap(`[data-key="item-${row.item}"]`);
          await row.finger();
        },
        async mouse(row) {
          await tab(row.tab, 'click');
          if (row.item) await page.click(`[data-key="item-${row.item}"]`);
          if (row.item) return page.mouse.click(...await grass());
          const points = typeof row.mouse === 'function' ? await row.mouse() : row.mouse;
          await page.mouse.move(...points[0]);
          await page.mouse.down();
          for (const point of points.slice(1)) await page.mouse.move(...point, { steps: 8 });
          await page.mouse.up();
        },
        async keyboard(row) {
          // Escape before anything is chosen: the marker of the row before is gone.
          await keys('Escape');
          await tab(row.tab, 'press');
          if (row.item) await page.locator(`[data-key="item-${row.item}"]`).press('Enter');
          await toGrass(row);
          await keys(...row.keys);
        },
      };
      // The day runs, and each step asks for a new one, so the next step comes while that is worked out.
      await page.click('[data-key="run"]');
      for (const [way, build] of Object.entries(ways)) {
        for (const row of tabs) {
          const before = (await standing())[row.counts];
          await build(row);
          await until(row.counts, (is) => is > before, `${row.tab} by ${way}`);
          await page.click('[data-key="undo"]');
          await until(row.counts, (is) => is === before, `${row.tab} by ${way}, taken back`);
        }
      }
    });
  });

  test(`choosing, moving, taking away and zooming at ${name}`, { timeout: 300_000 }, async () => {
    await play(size, async ({ page, saved, standing, count, tab, at, touch }) => {
      await tab('rides');
      await page.tap('[data-key="item-carousel"]');
      // Left of the avenue, on grass where it fits.
      const middle = await onScreen(page, 24.5, 45.5);
      await page.touchscreen.tap(...middle);
      await count('rides', 2);
      // Pip lets the day run now. It is stopped, so that nobody walks under the finger and the view stays.
      await page.waitForSelector('[data-key="run"][aria-pressed="true"]');
      await page.tap('[data-key="run"]');
      await page.waitForSelector('[data-key="run"][aria-pressed="false"]');

      // What was just put down is chosen: Take away takes it at once, undo brings it back.
      await page.tap('[data-key="remove-it"]');
      await count('rides', 1);
      await page.tap('[data-key="undo"]');
      await count('rides', 2);
      // Tapped once too often: Undo stays where it is, and Redo beside it puts the step there again.
      const undoAt = await page.locator('[data-key="undo"]').boundingBox();
      await page.tap('[data-key="undo"]');
      await count('rides', 1);
      assert.deepEqual(await page.locator('[data-key="undo"]').boundingBox(), undoAt, 'Undo never moves');
      await page.tap('[data-key="redo"]');
      await count('rides', 2);

      // Chosen with a tap, then a finger that starts on it carries it elsewhere. The tap on a button right after is not lost.
      // Taking away with somebody on it sends the sun on: the tap comes when it stands again, on a spot without an animal.
      await page.waitForFunction(() => {
        const { t } = window['__peek']();
        const still = window['__last'] === t;
        window['__last'] = t;
        return still;
      }, null, { polling: 500 });
      const before = await saved();
      // The ride stands a little above the finger that put it down.
      const ride = /** @type {[number, number]} */ ([middle[0], middle[1] - 30]);
      await page.touchscreen.tap(...await page.evaluate(noAnimal, ride));
      await page.waitForSelector('[data-key="move-it"]');
      await touch.stroke(ride, await onScreen(page, 38, 50));
      await tab('stalls');
      await page.waitForFunction(([key, old]) => JSON.parse(window.localStorage.getItem(key)).data.islands[0].park !== old, [KEY, before]);
      await count('rides', 2);

      // By keyboard: choose, walk, put down, throw away.
      await tab('rides', 'press');
      await page.locator('[data-key="item-caterpillar-train"]').press('Enter');
      // Down and then left, to open grass beside the avenue.
      for (const key of ['ArrowDown', 'ArrowDown', ...Array(6).fill('ArrowLeft')]) await page.keyboard.press(key);
      assert.equal(await page.locator('.mark-cursor').count(), 1);
      await page.keyboard.press('Enter');
      await count('rides', 3);
      await page.waitForSelector('[data-key="remove-it"]');
      await page.keyboard.press('Delete');
      await count('rides', 2);

      // Two fingers zoom the park and put nothing down, also with something chosen.
      await tab('green');
      await page.tap('[data-key="item-tree"]');
      const planted = (await standing()).things;
      await touch.pinch(at(0.5, 0.5));
      assert.equal((await standing()).things, planted, 'a pinch puts nothing down');
      await touch.pinch(at(0.5, 0.5), 700);
      assert.equal((await standing()).things, planted, 'nor does a slow one');

      // One finger that slides pushes the park and keeps the tree in the hand; the tap after it puts it down.
      const avenue = () => page.evaluate(() => window['__peek']().screenOf(32, 44));
      const was = await avenue();
      await touch.slide(at(0.6, 0.5), at(0.3, 0.56));
      const now = await avenue();
      assert.ok(now[0] < was[0] - size.width * 0.2, `the park went along: from ${was} to ${now}`);
      assert.equal((await standing()).things, planted, 'and nothing was put down');
      await page.waitForSelector('[data-key="drop"]');
    });
  });
}
