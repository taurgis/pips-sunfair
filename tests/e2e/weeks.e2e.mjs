/**
 * The first fourteen days at the size of a small phone and of a tablet, played by a program child (docs/plan.md, D2).
 * On day one it follows Pip's hand. After that it puts down what the cart brings and what is new in the strip, taps a
 * balloon, asks Pip for help, drags the sun to the evening, opens the cloud and picks a letter. No day may bring two
 * new things to learn. Then the clock goes ten days ahead, with a full album, and the child is welcomed back.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import words from '../../src/ui/play/coach-words.js';
import { byHand, drag, follow, hand } from './by-hand.mjs';

const DAYS = 14;
const END = 1200;
const SIZES = [{ width: 375, height: 667 }, { width: 1024, height: 768 }];
const LINE = Object.fromEntries(Object.entries(words.en).filter(([, text]) => typeof text === 'string'));
const REFUSALS = new Set(Object.values(words.en.refuse));
/** The lines that bring something new to learn. Weather and the guest ask nothing of the fingers that is new. */
const LESSONS = ['thirsty', 'paper', 'letters', 'toilet', 'theme', 'train', 'track'];
const GIFTS = ['sun-clock', 'moonflower'];
/** What the strip has new on a day, and in which tab. */
const NEW = { 2: ['stalls', 'chips'], 3: ['stalls', 'drinks'], 4: ['green', 'bin'], 5: ['green', 'parasol'], 6: ['stalls', 'toilet'] };
/** Places on the screen to tap for putting something down, as shares of it: from the middle outwards. */
const PLACES = [0.5, 0.35, 0.65, 0.2, 0.8].flatMap((x) => [0.5, 0.4, 0.6, 0.32, 0.68].map((y) => [x, y]));

const peek = (page) => page.evaluate(() => {
  const { day, t, rides, things, ready } = window['__peek']();
  return { day, t, rides, things, ready };
});

async function seconds(page, many) {
  for (let i = 0; i < many; i++) {
    await page.evaluate(() => window['__second']());
    // The day is worked out beside the page: let it answer.
    await new Promise((done) => setTimeout(done, 5));
  }
}

/** Waits for the day that was asked for, a frame at a time. */
async function planned(page) {
  for (let i = 0; i < 200 && !(await peek(page)).ready; i++) await seconds(page, 1);
}

const visible = (page, key) => page.locator(`[data-key="${key}"]`).first().isVisible();

async function tap(page, key) {
  if (!(await visible(page, key))) return false;
  // What is new wiggles for under three seconds where the tray shows it, and Playwright waits until it is still.
  await page.tap(`[data-key="${key}"]`, { timeout: 5000 }).catch(() => {});
  await seconds(page, 1);
  return true;
}

/** Stops going along with somebody, on foot or on a train. */
async function letGo(page) {
  if (await tap(page, 'along-off')) await seconds(page, 3);
  await tap(page, 'follow');
}

/** Opens the tray at this kind: by Build, and by way of the button back to the kinds. */
async function openTab(page, tab) {
  await tap(page, 'drop');
  await tap(page, 'build');
  const back = page.locator('.play-tab--back');
  if (await back.isVisible()) {
    if (await back.getAttribute('data-key') === `tab-${tab}`) return;
    await page.tap('.play-tab--back');
    await seconds(page, 1);
  }
  await tap(page, `tab-${tab}`);
}

/** From a tab of the strip onto the park, at one place after another until it stands. @returns {boolean} */
async function put(page, size, tab, kind) {
  if (!(await visible(page, `item-${kind}`))) await openTab(page, tab);
  if (!(await tap(page, `item-${kind}`))) return false;
  const before = await peek(page);
  for (const [x, y] of PLACES) {
    await page.touchscreen.tap(x * size.width, y * size.height);
    await seconds(page, 1);
    const now = await peek(page);
    if (now.rides > before.rides || now.things > before.things) {
      await planned(page);
      return true;
    }
    // A tap on a visitor follows them, on a train rides along, on a thing chooses it: let go and choose again.
    await letGo(page);
    if (!(await visible(page, `item-${kind}`))) await openTab(page, tab);
    await tap(page, `item-${kind}`);
  }
  return false;
}

/** Drags the sun to this share of the arc. */
async function sunTo(page, share) {
  await letGo(page);
  const arc = await page.locator('[data-key="sun"]').boundingBox();
  const y = arc.y + arc.height / 2;
  const x = share >= 1 ? arc.x + arc.width + 30 : arc.x + arc.width * share;
  await drag(page, [[arc.x + 4, y], [arc.x + arc.width / 2, y], [x, y]]);
  await seconds(page, 2);
}

/** The park as it was last saved: what the cart holds, what is known, the hearts and the open areas. */
const saved = (page) => page.evaluate(() => {
  const park = JSON.parse(localStorage.getItem('pip-sunfair.v1') ?? '{}').data?.islands?.[0]?.park;
  const { k = 0, n = [], h = 0, o = [] } = park ? JSON.parse(park) : {};
  const help = JSON.parse(localStorage.getItem('pip-sunfair.v1') ?? '{}').data?.islands?.[0]?.help ?? {};
  return { cart: k, known: n, hearts: h, open: o, help };
});

/** The rides that the cart brings, and what came as a gift. */
async function unpack(page, size, given) {
  const { known } = await saved(page);
  for (const gift of GIFTS) {
    if (known.includes(gift) && !given.has(gift) && await put(page, size, 'rides', gift)) given.add(gift);
  }
  const rides = known.filter((kind) => !GIFTS.includes(kind) && kind !== 'coaster');
  // Once nothing goes down anywhere in sight, this child does not look further: the park on its screen is full.
  for (let i = 0; i < 6 && !given.has('full'); i++) {
    const { cart } = await saved(page);
    if (!cart) break;
    if (!(await put(page, size, 'rides', rides[i % rides.length]))) given.add('full');
  }
}

/** When the hand draws a round of rails, the child draws it too: the chest on day two, the train on day eight. */
async function draws(page, what) {
  for (let s = 0; s < 25 && !(await saved(page)).help[what]; s++) {
    await seconds(page, 1);
    const shown = await hand(page);
    if (!shown) continue;
    // Once the rails lie the hand goes on to "ride along", which is not this child's business (e2e/along).
    const key = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('data-key'), [shown.x, shown.y]);
    if (key === 'along') break;
    if (shown.way) await drag(page, shown.way);
    else await page.touchscreen.tap(shown.x, shown.y);
  }
  await planned(page);
  // The strip is put away again.
  await tap(page, 'tray-close');
}

/** A day after the first. */
async function later(page, size, day, given) {
  // The cloud blew away last evening: the child sits and looks while the view goes to the elephant and she gets up.
  if (day === 3) await seconds(page, 26);
  if (day === 2) await draws(page, 'track');
  if (day === 8) await draws(page, 'train');
  if (NEW[day]) await put(page, size, ...NEW[day]);
  await unpack(page, size, given);
  await seconds(page, 4);
  // Half way through the day, the balloons; Pip helps with what is asked.
  await sunTo(page, 0.6);
  if (await tap(page, 'balloon-0')) {
    for (let i = 0; i < 3; i++) await tap(page, 'help');
    await planned(page);
  }
}

/** Plays the first day to its stall by Pip's hand, and puts down the rest of the cart. */
async function first(page, size, given) {
  for (let s = 0; s < 400; s++) {
    await seconds(page, 1);
    if ((await peek(page)).things >= 1) break;
    await follow(page);
  }
  await unpack(page, size, given);
  await seconds(page, 30);
}

async function game(browser, url, size) {
  const context = await browser.newContext({ viewport: size, hasTouch: true, locale: 'en-GB' });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.addInitScript(byHand);
  await page.goto(url);
  await page.waitForSelector('#loading.is-done', { state: 'attached' });
  await page.tap('[data-key="play"]');
  await page.waitForFunction(() => window['__peek']().ready);
  await page.evaluate(() => window['__start']());
  await seconds(page, 1);
  return { context, page, problems };
}

const names = (said) => said.map((text) => Object.keys(LINE).find((name) => LINE[name] === text)).filter(Boolean);
/** The lines said since the last time. */
async function heard(page) {
  return names(await page.evaluate(() => {
    const seen = window['__seen'];
    return seen.said.splice(0, seen.said.length);
  }));
}

for (const size of SIZES) {
  test(`fourteen days at ${size.width}x${size.height}: the garden opens, and one new thing a day`, { timeout: 1_200_000 }, async () => {
    const server = await preview({ preview: { port: 4182, strictPort: false } });
    const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
    try {
      const url = server.resolvedUrls.local[0];
      const { page, problems } = await game(browser, url, size);
      const days = [];
      const given = new Set();
      for (let day = 1; day <= DAYS; day++) {
        assert.equal((await peek(page)).day, day, `day ${day} begins`);
        if (day === 1) await first(page, size, given);
        else await later(page, size, day, given);
        await sunTo(page, 1);
        await seconds(page, 4);
        assert.ok((await peek(page)).t >= END, `day ${day} reaches the evening, not ${JSON.stringify(await peek(page))}`);
        // The buttons of the card wait a moment after it comes (ui/play/evening.js).
        await page.waitForSelector('.play-evening:not([hidden])', { timeout: 30_000 });
        // Not waitForFunction: it looks on a frame, and here frames come only when asked for (by-hand.mjs).
        await page.waitForSelector('.play-evening [data-settling]', { state: 'detached' });
        const opens = await visible(page, 'open');
        if (opens) await tap(page, 'open');
        await seconds(page, 2);
        const letter = ['plain', 'warm', 'plain', 'rain'][day % 4];
        const lines = await heard(page);
        const { hearts, open, help, known } = await saved(page);
        const { rides, things } = await peek(page);
        const park = { hearts, open, rides, things, help, gifts: known.filter((kind) => GIFTS.includes(kind)).length };
        days.push({ day, opens, lines, ...park });
        if (!(await tap(page, `letter-${letter}`))) assert.ok(await tap(page, 'letter-plain'), `day ${day} has a letter`);
        await seconds(page, 3);
        await planned(page);
      }
      for (const d of days) {
        const park = `${d.rides} rides ${d.things} things ${d.hearts} hearts ${d.open}${d.opens ? ' (a cloud opens)' : ''}`;
        console.log(`day ${d.day}: ${park}: ${d.lines.join(' ')}`);
      }

      assert.ok(days[1].opens, 'the flower garden opens on the evening of day 2 for who helps');
      assert.ok(days[1].help.track, 'the chest of rails is drawn on day 2');
      assert.ok(days[2].lines.includes('wake'), 'on the morning after, the view goes to who wakes');
      const taught = new Set();
      for (const [n, { day, lines, gifts }] of days.entries()) {
        assert.ok(gifts - (days[n - 1]?.gifts ?? 0) <= 1, `day ${day}: one gift at most in a morning`);
        // A lesson that was not taken up may be said again; only its first time is something new.
        const lessons = LESSONS.filter((name) => lines.includes(name) && !taught.has(name));
        assert.ok(lessons.length <= 1, `day ${day} brings one new thing, not ${lessons}`);
        for (const name of lessons) taught.add(name);
      }
      // No line of the coach comes twice on one day. What a guest wishes is said again to who taps them.
      const twice = await page.evaluate(() => window['__seen'].twice);
      assert.deepEqual(twice.filter((text) => Object.values(LINE).includes(text) && !REFUSALS.has(text)), []);
      assert.equal(days.at(-1).gifts, GIFTS.length, 'both gifts came');

      // A photo, home, and ten days later.
      await tap(page, 'photo');
      await seconds(page, 2);
      await page.tap('[data-key="home"]');
      // Only the date is moved on; timers and frames stay the browser's own.
      await page.addInitScript(() => {
        const Real = Date;
        const ahead = 10 * 86_400_000;
        window.Date = /** @type {any} */ (class extends Real {
          constructor(...parts) {
            super(...(parts.length ? /** @type {[number]} */ (parts) : [Real.now() + ahead]));
          }

          static now() {
            return Real.now() + ahead;
          }
        });
      });
      await page.reload();
      await page.waitForSelector('#loading.is-done', { state: 'attached' });
      await page.tap('[data-key="play"]');
      await page.waitForSelector('[data-key="back"] img', { state: 'visible' });
      const bubble = await page.locator('.play-say p').first().innerText();
      assert.ok([words.en.pause, words.en.rails].includes(bubble), `Pip says what they did, not "${bubble}"`);
      await page.touchscreen.tap(size.width / 2, size.height / 2);
      await page.waitForSelector('[data-key="back"]', { state: 'detached' });
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
