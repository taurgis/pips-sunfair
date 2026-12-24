#!/usr/bin/env node
/**
 * @file `node tools/ride-sheet.mjs <ride> [--out dir] [--film]`: one page that puts our ride beside its sheet
 * (docs/rides/). From four sides, a row of pictures of a round, from a seat, level beside the drawing, and every
 * point of the sheet with a yes or a reason (tools/ride-sheet/<ride>.js). The pictures of the page are drawn from the
 * baked shapes and the numbers of the ride. `--film` also writes one round as a film from the painter of the game, by
 * day and in the evening (tools/ride-sheet/film.mjs).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encode } from './bake/png.mjs';
import { ROOT } from './bake/models.mjs';
import { boxFor, draw, seen } from './ride-sheet/draw.mjs';
import { film } from './ride-sheet/film.mjs';
import { shapesOf } from './ride-sheet/scene.mjs';

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const kind = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
if (!kind) {
  console.error('usage: node tools/ride-sheet.mjs <ride> [--out dir] [--film]');
  process.exit(1);
}
const out = option('--out') ?? join(ROOT, 'dist', 'ride-sheet', kind);

/** Each pixel `n` wide and high. */
function enlarge({ width, height, data }, n) {
  const big = new Uint8Array(width * n * height * n * 3);
  for (let y = 0; y < height * n; y++) {
    for (let x = 0; x < width * n; x++) {
      const from = (Math.floor(y / n) * width + Math.floor(x / n)) * 3;
      big.set(data.subarray(from, from + 3), (y * width * n + x) * 3);
    }
  }
  return { width: width * n, height: height * n, data: big };
}

const png = ({ width, height, data }) => encode(data, width, height);
const image = (picture, caption, n = 2) => {
  const big = enlarge(picture, n);
  const data = png(big).toString('base64');
  return `<figure><img src="data:image/png;base64,${data}" width="${big.width}" height="${big.height}" alt=""><figcaption>${caption}</figcaption></figure>`;
};

// The parts that move as the park draws them at normal zoom, with the visitors of the game.
const ride = await shapesOf(kind, 1, true);
const { default: sheet } = await import(`./ride-sheet/${kind}.js`);
const { w, h, tall } = ride.spec;
const radius = Math.hypot(w, h) / 2.6;
const box = boxFor(radius, tall);
const { round, start, end } = ride;
const moving = start + (end - start) * 0.37;
const at = (k) => start + (end - start) * k;

/** The moments of one round, from the first at the door to the last at the gate. */
const MOMENTS = [
  [round.from + 7, 'getting on'],
  [start - 1, 'all sit'],
  [at(0.12), 'setting off'],
  [at(0.37), 'full speed'],
  [at(0.62), 'full speed, later'],
  [at(0.93), 'slowing down'],
  [end + 3, 'getting off'],
  [round.to + 5, 'the last ones leave'],
];

const SIDES = ['as in the park', 'turned a quarter', 'from behind', 'three quarters'];
const sides = SIDES.map((caption, i) => image(draw(ride.at(moving), { box, side: i / 4 }), caption));
const row = MOMENTS.map(([t, caption]) => image(draw(ride.at(t), { box }), caption, 1));
const evening = [image(draw(ride.at(moving), { box, evening: true }), 'evening'), image(draw(ride.at(moving), { box, ground: [128, 128, 128] }), 'on grey')];
const eyes = sheet.seat.map((n) => {
  const t = at(0.3);
  const [x, y, height, turn] = ride.show.carry(n, ride.show.time(round, t), t);
  return image(seen(ride.at(t, { except: n }), [x, height + 0.46, y], turn), `from seat ${n}`);
});
const flat = { width: Math.ceil(radius * 2 * 64) + 16, height: Math.ceil(tall * 64) + 30, ax: Math.ceil(radius * 64) + 8, ay: Math.ceil(tall * 64) + 20 };
const level = ['front', 'side'].map((from, i) => image(draw(ride.at(moving), { view: 'level', side: i / 4, box: flat }), `level, from the ${from}`));
const drawing = readFileSync(`${ROOT}docs/rides/drawings/${kind}.svg`, 'utf8');

const points = sheet.answers
  .map(([title, list]) => {
    const rows = list.map(([point, said, note]) => `<tr class="${said}"><td>${point}</td><th>${said}</th><td>${note}</td></tr>`);
    return `<h3>${title}</h3><table>${rows.join('')}</table>`;
  })
  .join('\n');

const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${kind}: ride sheet</title>
<style>body{font:14px/1.45 system-ui,sans-serif;background:#fffdf7;color:#2b2a33;margin:20px;max-width:1240px}
section{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}figure{margin:0}img{image-rendering:pixelated;max-width:100%;height:auto}
table{border-collapse:collapse;width:100%}td,th{border-top:1px solid #ddd;padding:4px 8px;text-align:left;vertical-align:top}
td:first-child{width:45%}.no th{color:#b3261e}.partly th{color:#8a5a00}.yes th{color:#1d6b33}svg{max-width:100%;height:auto}</style>
<h1>${kind}</h1><p>Drawn from the baked shapes (normal zoom) and the numbers of the ride. The films are by the painter of the game.</p>
<h2>From four sides</h2><section>${sides.join('')}</section>
<h2>One round</h2><section>${row.join('')}</section>
<h2>Evening, and in grey</h2><section>${evening.join('')}</section>
<h2>From a seat</h2><section>${eyes.join('')}</section>
<h2>Beside the drawing</h2><section>${level.join('')}</section>${drawing}
<h2>The points of the sheet</h2>${points}
</html>\n`;
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'index.html'), page);
console.log(join(out, 'index.html'));

if (args.includes('--film')) await film(kind, out);
