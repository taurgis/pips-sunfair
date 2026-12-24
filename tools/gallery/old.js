/**
 * @file The pictures of the first pixel park (docs/reference/park/), read as data, beside the new ones. Lit with the
 * same daylight, so that only the pictures differ.
 */
import { BAKED } from './data.js';
import { greyOf, lit, pixelsOf, show } from './paint.js';

const SITE = '/docs/reference/park/site';
const KINDS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
const NAMES = {
  train: 'caterpillar-train',
  cups: 'teacups',
  wheel: 'sunflower-wheel',
  pond: 'swan-pond',
  giraffe: 'giraffe-slide',
  boat: 'swing-boat',
  octopus: 'octopus-ride',
  turtle: 'turtle-ride',
  frog: 'frog-tower',
  ice: 'icecream',
  drink: 'drinks',
  fries: 'chips',
  wc: 'toilet',
  tent: 'shelter',
  gelephant: 'elephant',
  gturtle: 'turtle',
  goctopus: 'octopus',
  ggiraffe: 'giraffe',
  ggoat: 'goat',
};
const CARRIED = ['cone', 'paper', 'brolr', 'brolb', 'balloonr', 'balloonb'];

/** The model and frame that a name of the old sheet is now. */
function newName(key) {
  let m;
  if ((m = /^v(\d+)\.(.*)$/.exec(key))) return [KINDS[Math.floor(m[1] / 3)], `${m[1] % 3}.${m[2]}`];
  if ((m = /^car(\d)\.(.*)$/.exec(key))) return ['car', `${m[1]}.${m[2]}`];
  if (key.startsWith('b.')) return ['balloons', key];
  if (key.startsWith('pip.')) return ['pip', key.slice(4)];
  if (CARRIED.includes(key)) return ['carried', key];
  const [head, frame = 'e'] = key.split('.');
  const name = NAMES[head] ?? head;
  return [name === 'elephant' && /^s\d/.test(frame) ? 'elephant-asleep' : name, frame];
}

let loaded;
async function load() {
  const text = await (await fetch(`${SITE}/js/sheet.js`)).text();
  const sheet = JSON.parse(/SHEET = (\{[\s\S]*?\});/.exec(text)[1]);
  const [colour, face] = await Promise.all([pixelsOf(`${SITE}/img/park0.webp`), pixelsOf(`${SITE}/img/face0.webp`)]);
  const of = new Map();
  for (const [key, box] of Object.entries(sheet)) {
    const [name, frame] = newName(key);
    if (!of.has(name)) of.set(name, new Map());
    of.get(name).set(frame, box.slice(0, 4));
  }
  return { colour, face, of };
}

/** The old picture of a frame, or null when the first pixel park had none. */
export async function oldPicture(name, frame, { grey = false } = {}) {
  loaded ??= load();
  const { colour, face, of } = await loaded;
  const box = of.get(name)?.get(frame);
  if (!box) return null;
  const [x, y, w, h] = box;
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const image = new ImageData(w, h);
  for (let v = 0; v < h; v++) {
    for (let u = 0; u < w; u++) {
      const i = ((y + v) * colour.width + x + u) * 4;
      if (!colour.data[i + 3]) continue;
      const [a, b] = [face.data[i] / 127.5 - 1, face.data[i + 1] / 127.5 - 1];
      const lamp = !face.data[i] && !face.data[i + 1];
      const own = [0, 1, 2].map((k) => colour.data[i + k]);
      let rgb = lamp ? own : lit(own, [a, Math.sqrt(Math.max(0, 1 - a * a - b * b)), b]);
      if (grey) rgb = [0, 1, 2].map(() => greyOf(...rgb));
      image.data.set([...rgb, colour.data[i + 3]], (v * w + u) * 4);
    }
  }
  canvas.getContext('2d').putImageData(image, 0, 0);
  return canvas;
}

/** Every model, the old picture beside the new one. `newPicture(name, frame)` makes the new one. */
export async function compareAll(box, newPicture, options) {
  box.replaceChildren();
  for (const [name, { json }] of BAKED) {
    if (json.live) continue; // no pictures to put side by side
    const frame = json.frames.e ? 'e' : Object.keys(json.frames)[0];
    const pair = document.createElement('div');
    pair.className = 'pair';
    const old = await oldPicture(name, frame, options);
    const now = await newPicture(name, frame);
    if (old) pair.append(show(old, 1, `${name} ${frame}: old`));
    pair.append(show(now, 1, old ? 'new' : `${name} ${frame}: new only`));
    box.append(pair);
  }
}
