/**
 * @file The painter beside the sketch: the same park, moment and zoom, at six moments of the day and three zooms.
 * `node tools/pack/run.mjs && node tests/render/gl/compare.mjs <folder> [webkit]` writes the pictures there, side by side
 * (sketch left), and prints how much they differ: the mean over red, green and blue, out of 255. At most 4 is asked for.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { openPages } from './browsers.mjs';
import { takeMoment } from './sketch-park.mjs';

const out = process.argv[2] ?? 'out';
const engine = process.argv[3] === 'webkit' ? 'webkit' : 'chromium';
mkdirSync(out, { recursive: true });

const MOMENTS = [20, 250, 500, 950, 1060, 1180];
const VIEWS = [
  { name: 'near', camera: { x: 31, y: 50, zoom: 1 } },
  { name: 'middle', camera: { x: 31, y: 44, zoom: 0.5 } },
  { name: 'far', camera: { x: 32, y: 34, zoom: 0.25 } },
];

/** In the page: how two pictures differ, and the two side by side with the places that differ marked below. */
async function compare([left, right]) {
  const load = (src) => new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.src = src;
  });
  const [a, b] = await Promise.all([load(left), load(right)]);
  const { width, height } = a;
  const paper = document.createElement('canvas');
  paper.width = width;
  paper.height = height;
  const pen = paper.getContext('2d', { willReadFrequently: true });
  const read = (image) => {
    pen.drawImage(image, 0, 0);
    return pen.getImageData(0, 0, width, height);
  };
  const one = read(a);
  const two = read(b);
  let sum = 0;
  let far = 0;
  const marks = pen.createImageData(width, height);
  for (let i = 0; i < one.data.length; i += 4) {
    let most = 0;
    for (let k = 0; k < 3; k++) {
      const d = Math.abs(one.data[i + k] - two.data[i + k]);
      sum += d;
      most = Math.max(most, d);
    }
    if (most > 24) far++;
    marks.data.set(most > 24 ? [255, 0, 220, 255] : [one.data[i] * 0.4, one.data[i + 1] * 0.4, one.data[i + 2] * 0.4, 255], i);
  }
  const sheet = document.createElement('canvas');
  sheet.width = width * 2 + 12;
  sheet.height = height;
  const draw = sheet.getContext('2d');
  draw.fillStyle = '#ffffff';
  draw.fillRect(0, 0, sheet.width, sheet.height);
  draw.drawImage(a, 0, 0);
  draw.drawImage(b, width + 12, 0);
  pen.putImageData(marks, 0, 0);
  return {
    mean: sum / (width * height * 3),
    far: far / (width * height),
    both: sheet.toDataURL('image/png'),
    marks: paper.toDataURL('image/png'),
  };
}

const save = (name, url) => writeFileSync(`${out}/${name}.png`, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));

const pages = await openPages({ engine });
let worst = 0;
try {
  for (const t of MOMENTS) {
    for (const { name, camera } of VIEWS) {
      const park = await pages.sketch.evaluate(takeMoment, { t, camera });
      await pages.painter.evaluate(async ([moment, how]) => {
        await window['park'].set(moment);
        window['park'].draw(how);
      }, [{ ...park, picture: undefined }, { t, camera, sparks: park.sparks, glows: park.glows }]);
      const ours = await pages.painter.evaluate(({ how }) => {
        window['park'].draw(how);
        return { picture: window['park'].picture(), missing: [...window['park'].missing], calls: window['park'].painter.stats.calls };
      }, { how: { t, camera, sparks: park.sparks, glows: park.glows } });
      const result = await pages.painter.evaluate(compare, [park.picture, ours.picture]);
      worst = Math.max(worst, result.mean);
      save(`${name}-${t}`, result.both);
      save(`${name}-${t}-differs`, result.marks);
      const hour = `${Math.floor(8 + t / 100)}:${String(Math.round(((t % 100) * 60) / 100)).padStart(2, '0')}`;
      console.log(`${name.padEnd(6)} ${hour.padStart(5)}: differs ${result.mean.toFixed(2)} of 255, ${(result.far * 100).toFixed(1)}% far off; `
        + `${ours.calls} drawings (sketch ${park.calls})${ours.missing.length ? `; missing ${ours.missing.join(' ')}` : ''}`);
    }
  }
} finally {
  if (pages.problems.length) console.log('problems:', [...new Set(pages.problems)].slice(0, 8));
  await pages.close();
}
console.log(`worst: ${worst.toFixed(2)} of 255`);
