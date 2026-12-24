/**
 * @file What the painter costs, on the park of the sketch with every set loaded: the longest step while it is made and
 * filled, drawings and memory in each view, our own time for a frame on a processor six times slower, and whether the
 * picture comes back after the graphics context is lost. `node tools/pack/run.mjs && node tests/render/gl/cost.mjs`.
 */
import { writeFileSync } from 'node:fs';
import { openPages } from './browsers.mjs';
import { takeMoment } from './sketch-park.mjs';

/** In the page, before anything else: how long each step before a frame takes. */
function watch() {
  const soon = window.requestAnimationFrame.bind(window);
  window['steps'] = [];
  window.requestAnimationFrame = (run) => soon((now) => {
    const from = performance.now();
    run(now);
    window['steps'].push(performance.now() - from);
  });
}

const ZOOMS = [1.6, 1, 0.75, 0.74, 0.5, 0.37, 0.36, 0.25, 0.2];
const MB = 1024 * 1024;

const pages = await openPages({ init: watch });
try {
  const { painter: page, sketch } = pages;
  const park = await sketch.evaluate(takeMoment, { t: 500, camera: { x: 32, y: 34, zoom: 0.25 } });
  await page.evaluate(async (moment) => {
    const sets = await fetch('/sheets/index.json').then((answer) => answer.json());
    await Promise.all(Object.keys(sets).map((set) => window['park'].painter.load(set)));
    await window['park'].set(moment);
  }, { ...park, picture: undefined });
  const steps = await page.evaluate(() => window['steps']);
  console.log(`steps: ${steps.length}, the longest ${Math.max(...steps).toFixed(1)} ms`);

  let most = { calls: 0, bytes: 0 };
  for (const zoom of ZOOMS) {
    for (const t of [500, 1180]) {
      const got = await page.evaluate(([how]) => {
        const { painter } = window['park'];
        window['park'].draw(how);
        painter.resize(window.innerWidth, window.innerHeight, 2);
        painter.frame(how.camera, window['park'].light(how.t), 0);
        return { calls: painter.stats.calls, sprites: painter.stats.sprites, bytes: painter.stats.bytes };
      }, [{ t, camera: { x: 32, y: 34, zoom }, sparks: park.sparks, glows: park.glows }]);
      most = { calls: Math.max(most.calls, got.calls), bytes: Math.max(most.bytes, got.bytes) };
      console.log(`zoom ${zoom} t ${t}: ${got.calls} drawings, ${got.sprites} pictures, ${(got.bytes / MB).toFixed(1)} MB`);
    }
  }
  console.log(`most: ${most.calls} drawings (at most 45), ${(most.bytes / MB).toFixed(1)} MB (under 75)`);

  const slow = await page.context().newCDPSession(page);
  await slow.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  for (const zoom of [1, 0.25]) {
    for (const moving of [false, true]) {
      const times = await page.evaluate(async ([how, move]) => {
        const { painter } = window['park'];
        const light = window['park'].light(how.t);
        const spent = [];
        for (let i = 0; i < 90; i++) {
          await new Promise((next) => window.requestAnimationFrame(next));
          const from = performance.now();
          if (move) window['park'].put();
          painter.frame(how.camera, light, i / 30);
          spent.push(performance.now() - from);
        }
        return spent.slice(10).sort((a, b) => a - b);
      }, [{ t: 500, camera: { x: 32, y: 34, zoom } }, moving]);
      console.log(`six times slower, zoom ${zoom}, ${moving ? 'with what moves' : 'standing'}: `
        + `middle ${times[times.length >> 1].toFixed(2)} ms, 95 of 100 under ${times[Math.floor(times.length * 0.95)].toFixed(2)} ms`);
    }
  }
  await slow.send('Emulation.setCPUThrottlingRate', { rate: 1 });

  const same = await page.evaluate(async () => {
    const { painter } = window['park'];
    const how = { x: 32, y: 34, zoom: 0.5 };
    const shot = () => {
      painter.frame(how, window['park'].light(1180), 0);
      return window['park'].picture();
    };
    const before = shot();
    painter.lose();
    await new Promise((done) => setTimeout(done, 600));
    // The sets come back in steps.
    const sets = await fetch('/sheets/index.json').then((answer) => answer.json());
    await Promise.all(Object.keys(sets).map((set) => painter.load(set)));
    const after = shot();
    const read = async (url) => {
      const image = await createImageBitmap(await (await fetch(url)).blob());
      const paper = new OffscreenCanvas(image.width, image.height).getContext('2d');
      paper.drawImage(image, 0, 0);
      return paper.getImageData(0, 0, image.width, image.height).data;
    };
    const [one, two] = [await read(before), await read(after)];
    let apart = 0;
    for (let i = 0; i < one.length; i += 4) if (one[i] !== two[i] || one[i + 1] !== two[i + 1] || one[i + 2] !== two[i + 2]) apart++;
    return { apart, before, after };
  });
  // The sets come back in another order, so a few pixels where two things are equally near may go to the other one.
  console.log(`after a lost context ${same.apart} pixels differ`);
  if (same.apart > 100 && process.argv[2]) {
    for (const name of ['before', 'after']) {
      writeFileSync(`${process.argv[2]}/lost-${name}.png`, Buffer.from(same[name].split(',')[1], 'base64'));
    }
  }
} finally {
  if (pages.problems.length) console.log('problems:', [...new Set(pages.problems)].slice(0, 8));
  await pages.close();
}
