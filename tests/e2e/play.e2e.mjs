/** The play screen in a real browser on a small phone: the park stays in view, the buttons are large, the keys do everything. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

/** Every button that is on the screen, and where the bars at the top and the bottom end. */
const measure = () => {
  const boxes = (selector) => [...document.querySelectorAll(selector)].map((node) => ({
    node, key: node.getAttribute('data-key'), box: node.getBoundingClientRect(),
  })).filter(({ box }) => box.width > 0);
  const middle = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
  // A button may be drawn smaller than it answers: then what a finger reaches counts, from its middle outwards.
  const answers = (node, box) => {
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const reach = (dx, dy) => {
      let n = 0;
      while (node.contains(document.elementFromPoint(x + dx * (n + 1), y + dy * (n + 1)))) n++;
      return n;
    };
    return Math.min(reach(-1, 0) + reach(1, 0), reach(0, -1) + reach(0, 1)) + 1;
  };
  const side = (node, box) => {
    const drawn = Math.min(box.width, box.height);
    return drawn >= 52 ? drawn : answers(node, box);
  };
  return {
    height: window.innerHeight,
    buttons: boxes('.play button').map(({ node, key, box }) => ({ key, side: side(node, box) })),
    top: Math.max(...boxes('.play-arc, .play-home, .play-run').map(({ box }) => box.bottom)),
    bottom: Math.min(...boxes('.play-tray').map(({ box }) => box.top)),
    coveredBy: middle?.closest('.play') ? middle.className : '',
  };
};

test('the park stays in view, the buttons are large and the keys do everything', { timeout: 90_000 }, async () => {
  const server = await preview({ preview: { port: 4176, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.addInitScript(() => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    await page.click('[data-key="play"]');
    await page.waitForFunction(() => window['__peek']().ready);
    await page.waitForSelector('[data-key="tab-rides"]');

    // The keyboard: on the first morning the rides lie open. Escape closes the tray, Enter on Build opens it again.
    await page.focus('[data-key="tab-rides"]');
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('[data-key="item-carousel"]'), false);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-key')), 'build');
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-key="item-carousel"]');
    const open = await page.evaluate(measure);
    assert.ok(open.bottom - open.top >= 0.6 * open.height, `the park keeps ${Math.round(open.bottom - open.top)} of ${open.height} px`);
    assert.equal(open.coveredBy, '', 'nothing lies over the middle of the park');
    assert.deepEqual(open.buttons.filter(({ side }) => side < 52), [], 'every button is 52 px or more');
    await page.focus('[data-key="item-carousel"]');
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('[data-key="item-carousel"]'), false);
    const closed = await page.evaluate(measure);
    assert.deepEqual(closed.buttons.filter(({ side }) => side < 52), [], 'every button is 52 px or more, with the tray closed');

    // The sun by keys: the slider under the arc is a stop of the Tab key.
    await page.focus('.play-range');
    await page.keyboard.press('PageUp');
    await page.keyboard.press('PageUp');
    assert.equal(await page.evaluate(() => window['__peek']().t), 200);
    assert.match(await page.getAttribute('.play-range', 'aria-valuetext') ?? '', /^10 /);
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
});
