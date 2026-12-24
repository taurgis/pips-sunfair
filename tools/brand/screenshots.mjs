/**
 * @file Pictures of the game itself: the ones a browser shows before it installs the game (`screenshots` in the
 * manifest, vite.config.js) and the strip in the README. Builds the game and plays it in a browser, so they show it as
 * it is, in a park that is put together here. The method is that of Pip's Penguins. They lie with the icons, which
 * are not kept for offline play.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { exportSave } from '../../src/platform/store.js';
import { sanitize } from '../../src/platform/save-shape.js';

const UPRIGHT = { viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 };
const WIDE = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 };
/** The README shows its pictures side by side, so they are small. */
const SMALL = { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 };

const RIDES = [
  ['carousel', 28, 40], ['teacups', 37, 40], ['caterpillar-train', 28, 47], ['sunflower-wheel', 39, 47],
  ['swan-pond', 21, 33], ['giraffe-slide', 38, 32],
];
const THINGS = [
  ['icecream', 33, 40], ['drinks', 25, 40], ['chips', 34, 46], ['toilet', 24, 46], ['bench', 31, 37], ['bin', 33, 37],
  ['parasol', 30, 34], ['lamp', 31, 42], ['lamp', 34, 42], ['tree', 26, 36], ['tree2', 40, 36], ['pink', 35, 34],
  ['bush', 27, 43], ['tulip', 36, 43], ['flag', 30, 30], ['tree', 43, 43], ['tree2', 22, 44], ['pink', 42, 28],
];

/** A save with a park on the first island, a week on. @returns {string} as the store writes it */
function lived() {
  const state = newState('home');
  Object.assign(state, { day: 8, cart: RIDES.length, known: RIDES.map(([kind]) => kind) });
  const park = createPark(state);
  for (const [kind, x, y] of RIDES) park.ask({ do: 'ride', kind, x, y }, 0);
  for (const [kind, x, y] of THINGS) park.ask({ do: 'thing', kind, x, y }, 0);
  const island = { park: packPark(park.state) };
  return exportSave(sanitize({ islands: [island], soundChosen: true, quality: 'high' }));
}

/** The sun by hand, to this share of the way along its arc. */
async function sunTo(page, share) {
  const arc = await page.locator('[data-key="sun"]').boundingBox();
  const y = arc.y + arc.height / 2;
  await page.mouse.move(arc.x + 4, y);
  await page.mouse.down();
  await page.mouse.move(arc.x + arc.width * share, y, { steps: 8 });
  await page.mouse.up();
}

/** Into the park, and the sun to this time of the day. */
const park = (share) => async (page) => {
  await page.click('[data-key="play"]');
  await page.waitForFunction(() => window.__pip().ready, undefined, { timeout: 90_000 });
  await sunTo(page, share);
};

const SHOTS = [
  { file: 'icons/shot-park-upright.jpg', screen: UPRIGHT, go: park(0.4) },
  { file: 'icons/shot-start-upright.jpg', screen: UPRIGHT },
  { file: 'icons/shot-park-wide.jpg', screen: WIDE, go: park(0.3) },
  { file: 'icons/shot-evening-wide.jpg', screen: WIDE, go: park(0.88) },
];
const STRIP = [{}, { go: park(0.2) }, { go: park(0.45) }, { go: park(0.88) }];

/** @returns {Promise<Buffer>} a picture of the game with the park of `lived` */
async function take(browser, url, save, { screen, go }) {
  const context = await browser.newContext({ ...screen, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block' });
  await context.addInitScript((text) => {
    window.__PIP_TEST__ = { attach: (peek) => { window.__pip = peek; } };
    window.localStorage.setItem('pip-sunfair.v1', text);
  }, save);
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForSelector('#loading.is-done', { state: 'attached', timeout: 90_000 });
  await go?.(page);
  // The pictures arrive, the visitors are on their way and Pip has said what he had to say.
  await page.waitForTimeout(9000);
  const picture = await page.screenshot({ type: 'jpeg', quality: 82 });
  await context.close();
  return picture;
}

/** Phone screens side by side in one picture. */
async function strip(browser, pictures, file) {
  const width = 300;
  const page = await browser.newPage({ viewport: { width: pictures.length * (width + 16) + 16, height: 100 } });
  const images = pictures.map((picture) => `<img style="width:100%;border-radius:14px" src="data:image/jpeg;base64,${picture.toString('base64')}">`);
  await page.setContent(`<body style="margin:16px;background:#2f6ea5;display:grid;grid-template-columns:repeat(${pictures.length},${width}px);`
    + `gap:16px">${images.join('')}</body>`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 82, fullPage: true });
  await page.close();
}

/** @param {string} root the folder of the game @returns {Promise<number>} how many pictures were taken */
export async function takeScreenshots(root) {
  await build({ root, logLevel: 'warn' });
  const server = await preview({ root, preview: { port: 4197, strictPort: false }, logLevel: 'warn' });
  const browser = await chromium.launch({
    executablePath: process.env.PIP_CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const save = lived();
  try {
    const url = server.resolvedUrls.local[0];
    for (const shot of SHOTS) writeFileSync(join(root, 'public', shot.file), await take(browser, url, save, shot));
    const small = [];
    for (const shot of STRIP) small.push(await take(browser, url, save, { screen: SMALL, ...shot }));
    await strip(browser, small, join(root, 'docs/pictures/screens.jpg'));
  } finally {
    await browser.close();
    await server.close();
  }
  return SHOTS.length + 1;
}
