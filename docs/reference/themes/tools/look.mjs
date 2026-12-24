// node tools/look.mjs [xmas|lny|hallo]: the dressed park by day and in the evening, in out/. Needs Playwright.
import './join.mjs';
import fs from 'node:fs';

const { page } = await import('../../park/tools/serve.mjs');
const theme = process.argv[2] ?? 'xmas';
const { pg, close } = await page('index.html', { w: 1024, h: 768 });
for (const [name, tick] of [['day', 500], ['evening', 1080], ['fireworks', 1134]]) {
  const [url, calls] = await pg.evaluate(async ([id, t]) => {
    const T = big.test;
    T.stop();
    await T.theme(id);
    Object.assign(T.W, { play: false, t });
    Object.assign(T.cam, { to: null, x: -2 * 32, y: 70 * 16 - 100, z: 1 });
    T.step(0.03);
    T.step(0.03);
    const c = document.querySelector('.gp-scene'), q = document.createElement('canvas');
    q.width = c.width;
    q.height = c.height;
    q.getContext('2d').drawImage(c, 0, 0);
    return [q.toDataURL(), T.D.stat.calls];
  }, [theme, tick]);
  fs.writeFileSync(`out/${theme}-${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(theme, name, calls, 'drawings');
}
await close();
