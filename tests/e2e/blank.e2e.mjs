/**
 * A graphics chip that refuses a shader, played in a real browser: without a part of the picture the park is still
 * drawn, and without the land a grown-up is told what was wrong instead of being shown an empty screen.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

/** Spoils every shader that holds `marker`, as a chip that cannot compile it would. */
const refuse = (marker) => {
  const source = WebGL2RenderingContext.prototype.shaderSource;
  WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
    return source.call(this, shader, text.includes(marker) ? `${text}\nnot a shader` : text);
  };
};

/** How many colours a screenshot holds, counted up to 100. */
async function colours(page) {
  // The middle of the screen, where no button lies.
  const png = (await page.screenshot({ clip: { x: 60, y: 200, width: 255, height: 200 } })).toString('base64');
  return page.evaluate(async (data) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const paper = new OffscreenCanvas(image.width, image.height).getContext('2d');
    paper.drawImage(image, 0, 0);
    const pixels = paper.getImageData(0, 0, image.width, image.height).data;
    const seen = new Set();
    for (let i = 0; i < pixels.length && seen.size < 100; i += 4) seen.add(`${pixels[i]},${pixels[i + 1]},${pixels[i + 2]}`);
    return seen.size;
  }, png);
}

async function withPage(marker, run) {
  const server = await preview({ preview: { port: 4199, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
    await page.addInitScript(() => {
      window['__PIP_TEST__'] = { attach: (peek) => { window['__peek'] = peek; } };
    });
    await page.addInitScript(refuse, marker);
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('#loading.is-done', { state: 'attached' });
    await run(page);
  } finally {
    await browser.close();
    await server.close();
  }
}

test('without the program of the leaning pictures the park is still drawn', { timeout: 90_000 }, async () => {
  await withPage('uniform vec2 uLean', async (page) => {
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.click('[data-key="play"]');
    await page.waitForFunction(() => window['__peek']().ready);
    await page.waitForSelector('[data-key="tab-rides"]');
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('.notice').count(), 0);
    assert.ok(await colours(page) >= 100, 'the park is there');
    assert.deepEqual(problems, []);
  });
});

test('without the program of the land a grown-up is told, not shown an empty screen', { timeout: 90_000 }, async () => {
  await withPage('uniform float uScale, uTime, uRain, uWet', async (page) => {
    await page.waitForSelector('.notice');
    assert.equal(await page.textContent('.notice p'), 'The park cannot be drawn here. Your park is saved. Please show this to a grown-up.');
    assert.match(await page.textContent('.notice-detail') ?? '', /^shader land: .+ · .+/);
    assert.ok(await page.isVisible('.notice button'));
  });
});

test('the check page makes every program of the game and draws a park', { timeout: 120_000 }, async () => {
  const server = await preview({ preview: { port: 4199, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.goto(`${server.resolvedUrls.local[0]}measure/check.html`);
    await page.waitForSelector('#copy:not([hidden])', { timeout: 90_000 });
    const text = await page.textContent('#result') ?? '';
    assert.match(text, /programs: (\d+) of \1 made/);
    assert.match(text, /drawing: error 0x0, a picture/);
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
    await server.close();
  }
});
