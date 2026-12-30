/** The words under the pictures of the two bottom rows, on small phones and in every language: whole, and with room to their button's edge. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { LOCALE_IDS, registerMessages, setLocale, t } from '../../src/i18n/index.js';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { nameKey } from '../../src/ui/names/index.js';
import messages from '../../src/ui/play/messages.js';
import '../../src/ui/play/themes.js';
import { onATablet } from 'pips-engine/testing/browser/game.mjs';
import { differingLanguages, SMALL_SCREENS, tightWords } from 'pips-engine/testing/browser/words.mjs';

registerMessages('play', messages);

const TABS = ['rides', 'stalls', 'green', 'path', 'track'];
/** From the edge of a button to its word, in px: the edge itself is 3, and on a chosen card a ring of 3 lies inside it. */
const ROOM = { tab: 5.9, item: 9 };
/** As long as a tab's word gets in the languages that are still to be written; the last shows where it may break. */
const LONG = ['Attraktionen', 'Аттракционы', 'Montaña rusa', 'Achterbahnen', 'Attrak\u00adtionen'];

/** The languages whose words on the two rows differ: one that has none of its own shows the English ones. */
const languages = () => differingLanguages(LOCALE_IDS, (locale) => {
  setLocale(locale);
  return [...TABS.map((name) => t(`play.tab.${name}`)), t('feast.tab'), ...Object.keys({ ...RIDES, ...THINGS }).map((kind) => t(nameKey(kind)))];
});

/** The words on the two rows that are on the screen with less than their room, cut off or broken (engine: testing/browser/words.mjs). */
const tight = async (page) => [
  ...await tightWords(page, { places: '.play-tab', room: ROOM.tab, headroom: 3 }),
  ...await tightWords(page, { places: '.play-item', room: ROOM.item, headroom: 3 }),
];

/** Puts a word under every tab, and lets each button come anew, as it does when its row or another language comes. */
const say = async (word) => {
  const tabs = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.play-tab'));
  const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  for (const tab of tabs) {
    /** @type {HTMLElement} */ (tab.querySelector('.play-label')).textContent = word;
    tab.style.display = 'none';
  }
  await frames();
  for (const tab of tabs) tab.style.display = '';
  await frames();
};

/** To the row of the kinds, from wherever the bottom of the screen is. */
async function kinds(page) {
  for (const button of ['[data-key="drop"]', '[data-key="build"]', '.play-tab--back']) {
    if (await page.isVisible(button)) await page.tap(button);
  }
}

/** Opens every kind that shows, chooses its first card, and collects what is too tight, at every size. */
async function rows(page) {
  const found = [];
  let seen = 0;
  for (const [width, height] of SMALL_SCREENS) {
    await page.setViewportSize({ width, height });
    await kinds(page);
    const tabs = await page.$$eval('.play-tab', (nodes) => nodes.filter((node) => !node.hidden).map((node) => node.getAttribute('data-key')));
    found.push(...(await tight(page)).map((line) => `${width}x${height} ${line}`));
    for (const tab of tabs) {
      await kinds(page);
      await page.tap(`[data-key="${tab}"]`);
      found.push(...(await tight(page)).map((line) => `${width}x${height} ${line}`));
      const first = page.locator('.play-item:not(.play-item--not)').first();
      if (await first.count() && await first.isVisible()) {
        await first.tap();
        seen += 1;
        found.push(...(await tight(page)).map((line) => `${width}x${height} chosen ${line}`));
      }
    }
  }
  return { found: [...new Set(found)], seen };
}

/** A park on day six (five tabs, with words) or the free island (everything there is). */
async function open(browser, url, locale, free) {
  const state = newState();
  state.cart = 20;
  state.day = 6;
  const save = exportSave(sanitize({ locale, localeChosen: true, quality: 'low', islands: [{ park: packPark(createPark(state).state) }] }));
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true });
  await onATablet(context);
  const page = await context.newPage();
  await page.addInitScript(([key, value]) => {
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      window.WebGL2RenderingContext.prototype[name] = () => {};
    }
    window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
    window.localStorage.setItem(key, value);
  }, ['pip-sunfair.v1', save]);
  await page.goto(url);
  await page.waitForSelector('#loading.is-done', { state: 'attached' });
  await page.tap(free ? '[data-key="free"]' : '[data-key="play"]');
  if (free) {
    // The free island asks first where to begin. A card answers once it has been there for a moment.
    await page.waitForSelector('[data-key="card-empty"]');
    await page.waitForFunction(() => !document.querySelector('.beginnings [data-settling]'));
    await page.tap('[data-key="card-empty"]');
  }
  await page.waitForFunction(() => window['__peek']().ready);
  await page.waitForSelector('[data-key="build"]');
  return { context, page };
}

/**
 * One test for each language and island, each with its own time: all of them in one took up to ten minutes on GitHub.
 * Nothing of the park is drawn, as only the buttons are measured and a drawing takes long without a graphics chip.
 */
for (const [i, locale] of languages().entries()) {
  for (const free of [false, true]) {
    const where = `${locale}${free ? ', free island' : ''}`;
    test(`the words on the two bottom rows fit their buttons, on small phones: ${where}`, { timeout: 600_000 }, async () => {
      const server = await preview({ preview: { port: 4196 + i * 2 + Number(free), strictPort: false } });
      const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
      try {
        const { page } = await open(browser, server.resolvedUrls.local[0], locale, free);
        const { found, seen } = await rows(page);
        assert.deepEqual(found, [], where);
        assert.ok(seen >= SMALL_SCREENS.length * 2, `only ${seen} cards were chosen`);
        if (free) return;
        // Words as long as other languages have them, in the tabs as they are.
        for (const [width, height] of [[320, 568], [568, 320]]) {
          await page.setViewportSize({ width, height });
          await kinds(page);
          for (const long of LONG) {
            await page.evaluate(say, long);
            // A word without a soft hyphen may break anywhere once its letters are at their smallest (ui/play/fit.js).
            const cut = (await tight(page)).filter((line) => !line.endsWith('is broken across two lines'));
            assert.deepEqual(cut, [], `${width}x${height}: every tab says ${long}`);
          }
        }
      } finally {
        await browser.close();
        await server.close();
      }
    });
  }
}
