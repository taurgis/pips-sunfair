/** The measuring page in real browsers: it runs to the end, reads its test pictures back exactly, and survives being closed halfway. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';

const BROWSERS = { chromium: [chromium, { executablePath: process.env.PIP_CHROMIUM || undefined }], webkit: [webkit, {}] };
const SIZES = { chromium: { width: 1024, height: 768 }, webkit: { width: 375, height: 667 } };

for (const [name, [browserType, options]] of Object.entries(BROWSERS)) {
  const missing = name === 'webkit' && !process.env.CI;
  test(`the measuring page runs to the end in ${name}`, { timeout: 600_000, skip: missing && 'WebKit is only installed on GitHub' }, async () => {
    const server = await preview({ preview: { port: 4180, strictPort: false } });
    const browser = await browserType.launch(options);
    try {
      const context = await browser.newContext({ viewport: SIZES[name] });
      const url = new URL('measure/?kort', server.resolvedUrls.local[0]).href;
      const problems = [];
      const open = async (address = url) => {
        const page = await context.newPage();
        page.on('pageerror', (error) => problems.push(error.message));
        page.on('request', (request) => {
          if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== new URL(url).origin) problems.push(request.url());
        });
        await page.goto(address);
        await page.waitForSelector('#go:not([hidden])');
        return page;
      };

      // Closed halfway: what was measured is still there, and it goes on behind the section that was running.
      const first = await open();
      await first.click('#go');
      await first.waitForFunction(() => /\(3 /.test(document.getElementById('status').textContent), null, { timeout: 120_000 });
      // When iOS ends a page for its memory, the page hears nothing of it. So it may not hear of this closing either: a page that
      // was told it went to the background measures the section again, which is what closing it by hand should do.
      await first.evaluate(() => window.addEventListener('visibilitychange', (event) => event.stopImmediatePropagation(), true));
      // What was measured is in two places. iOS opens the same address again, which holds it. Somebody who closes the tab and
      // taps the link once more gets it from the Cache API; in Playwright's WebKit a new page did not have that, so only Chromium does this.
      const address = first.url();
      assert.match(address, /#kept=/);
      await first.close();
      const page = await open(name === 'webkit' ? address : url);
      assert.match(await page.textContent('#result'), /\[device\]\nscreen [\s\S]*PAGE CLOSED while measuring "park"/);
      await page.click('#go');
      await page.waitForFunction(() => document.getElementById('result').textContent.endsWith('END'), null, { timeout: 420_000 });

      const text = await page.textContent('#result');
      console.log(text);
      assert.doesNotMatch(text, /ERROR|WRONG|did not work|did not start/);
      for (const part of ['WebGL2: yes', 'in a worker (no modules)', 'sprites with one depth for each picture', 'webp as an image: RGB exact, RGBA exact',
        'png as an image: RGB exact, RGBA exact', 'coaster 1: longest picture', 'notes ', '60 MB: stays open']) {
        assert.ok(text.includes(part), `the text misses "${part}"`);
      }
      for (const part of ['RGBA32F yes, RGBA16I yes', '(a) twelve rides:', '(b) twelve rides with 96 riders:',
        '(b) the four drawings on the chip together:']) assert.ok(text.includes(part), `no "${part}"`);

      // One section alone, for somebody who has measured before: kept apart from the whole measurement.
      const alone = await open(`${url}&only=turning`);
      await alone.click('#go');
      await alone.waitForFunction(() => document.getElementById('result').textContent.endsWith('END'), null, { timeout: 120_000 });
      const short = await alone.textContent('#result');
      assert.match(short, /\[device\][\s\S]*\[turning\]\ntextures read/);
      assert.doesNotMatch(short, /\[park\]|ERROR/);
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
      await server.close();
    }
  });
}
