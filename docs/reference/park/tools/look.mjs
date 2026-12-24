// node tools/look.mjs: the full park and a ride, as two pictures in out/. Needs Playwright.
import { page } from './serve.mjs';

const { pg, close } = await page('index.html', { w: 1024, h: 768 });
await pg.waitForTimeout(1500);
await pg.screenshot({ path: 'out/park.png' });
const id = await pg.evaluate(() => { const T = big.test; T.W.t = 600; T.step(0.05); const r = T.p.rides.find((x) => x.k === 'coaster'); T.R3.board(r.id); return r.id; });
await pg.waitForFunction(() => big.test.R3.state?.stage === 'in', null, { timeout: 30000 });
await pg.waitForTimeout(5000);
await pg.screenshot({ path: 'out/ride.png' });
console.log('ride', id);
await close();
