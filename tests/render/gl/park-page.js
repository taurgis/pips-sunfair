/**
 * @file A page that draws the park of the sketch with the painter of the game and the pictures of the game (compare.mjs
 * and cost.mjs drive it).
 */
import { createPainter } from '/src/render/gl/index.js';
import { webSource } from '/src/render/gl/sheets.js';
import { lightAt } from '/src/render/sky/index.js';

/** The sketch's numbers for the ground, as the game names them. */
const GROUND = [1, 2, 3, 0, 4, 5, 6];
const ANIMALS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
const MODELS = {
  train: 'caterpillar-train', cups: 'teacups', wheel: 'sunflower-wheel', boat: 'swing-boat', pond: 'swan-pond', octopus: 'octopus-ride',
  turtle: 'turtle-ride', frog: 'frog-tower', giraffe: 'giraffe-slide', ice: 'icecream', drink: 'drinks', fries: 'chips', wc: 'toilet', tent: 'shelter',
};
const CARRIED = ['balloonr', 'balloonb', 'brolr', 'brolb', 'cone', 'paper'];

/** Animals that have a new form since the sketch: no steps of a walk, only standing and sitting, named by the direction. */
const NEW_FORM = ['rabbit', 'duck'];
function posed(frame) {
  const sit = /^sit(\d)$/.exec(frame);
  return sit ? `sit.${sit[1]}` : `stand.${/^stand(\d)$/.exec(frame)?.[1] ?? /\.(\d)$/.exec(frame)?.[1] ?? 0}`;
}

/** The model and frame of the game that has the picture of the sketch with this name. */
export function named(key) {
  let found = /^v(\d+)\.(.*)$/.exec(key);
  if (found) {
    const animal = ANIMALS[Math.floor(Number(found[1]) / 3)];
    return [animal, `${Number(found[1]) % 3}.${NEW_FORM.includes(animal) ? posed(found[2]) : found[2]}`];
  }
  found = /^car(\d)\.(.*)$/.exec(key);
  if (found) return ['car', `${found[1]}.${found[2]}`];
  if (key.startsWith('pip.')) return ['pip', key.slice(4)];
  if (key.startsWith('b.')) return ['balloons', key];
  if (CARRIED.includes(key)) return ['carried', key];
  const [base, frame = 'e'] = key.split('.');
  if (/^g(elephant|turtle|octopus|giraffe|goat)$/.test(base)) {
    const name = base.slice(1);
    const asleep = name === 'elephant' ? frame.startsWith('s') : frame === 'e';
    return [asleep ? `${name}-asleep` : name, frame];
  }
  return [MODELS[base] ?? base, frame];
}

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
const painter = createPainter(canvas, { source: webSource('/sheets/') });
const sets = await fetch('/sheets/index.json').then((answer) => answer.json());
const owner = new Map(Object.entries(sets).flatMap(([set, about]) => about.models.map((model) => [model, set])));
const missing = new Set();

/** Everything of one moment, given to the painter. `park` is what takeMoment gave. */
async function give(park) {
  const wanted = new Set();
  const items = [...park.still.flat(), ...park.live];
  for (const item of items) {
    const [model] = named(item[4]);
    if (owner.has(model)) wanted.add(owner.get(model));
    else missing.add(item[4]);
  }
  await Promise.all([...wanted].map((set) => painter.load(set)));
  const casting = new Set();
  for (const set of wanted) {
    const sheet = await fetch(`/sheets/${set}.json`).then((answer) => answer.json());
    for (const [name, model] of Object.entries(sheet.models)) if (model.casts) casting.add(name);
  }
  const numbers = ([x, height, y, front, key, how]) => {
    const [model, frame] = named(key);
    const id = painter.id(model, frame);
    if (!id) missing.add(key);
    // The sketch says "no shadow leaned over" for what has a baked one; the painter knows that by itself.
    return [id, x, height, y, front, casting.has(model) ? how & ~8 : how, 0];
  };
  park.still.forEach((list, block) => painter.still(block, new Float32Array(list.flatMap(numbers)), list.length));
  const ground = new Uint8Array(4096);
  for (let i = 0; i < 4096; i++) {
    ground[i] = GROUND[park.map[i * 4]] | (park.map[i * 4 + 1] ? 8 : 0) | (park.map[i * 4 + 2] ? 16 : 0);
  }
  painter.map(ground);
  park.tracks.forEach((data, i) => painter.lines(`track ${i}`, new Float32Array(data)));
  return park.live.map(numbers);
}

let live = [];
window['park'] = {
  painter,
  missing,
  async set(park) {
    live = await give(park);
  },
  /** One frame at tick t; the lists of the moment stay. */
  draw({ t, camera, sparks, glows }) {
    painter.resize(window.innerWidth, window.innerHeight, 1);
    for (const item of live) painter.put(...(/** @type {[number, number, number, number, number, number, number]} */ (item)));
    painter.frame(camera, lightAt(t), 0, { sparks: new Float32Array(sparks), glows: new Float32Array(glows) });
  },
  /** What moves, put once more. */
  put() {
    for (const item of live) painter.put(...(/** @type {[number, number, number, number, number, number, number]} */ (item)));
  },
  light: lightAt,
  picture: () => canvas.toDataURL('image/png'),
};
window['ready'] = true;
