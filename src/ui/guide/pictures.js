/**
 * @file The small moving picture on each card of the book: what the finger does, made of the hand, the pictures of the tray
 * and the buttons, moved by guide.css. In calm motion it is two still pictures beside each other: before, and after.
 */
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

/** The drawings of the play screen, handed in: a part of ui/ does not reach into another. @typedef {(name: string) => Element} Draw */

/**
 * A part of a scene, placed by its middle in percent of the stage. `as`: a round button, a button that is pressed in, a
 * dashed line or round that the finger drew, or a number. `s`: how large, in percent of the usual size.
 * @typedef {[string, number, number, { as?: 'button'|'pressed'|'balloon'|'line'|'ring'|'count', s?: number }?]} Bit
 */
/** @typedef {{ before: Bit[], after: Bit[], from?: [number, number], at: [number, number] }} Scene `from`: the finger drags from there */

const BUTTON = { as: /** @type {const} */ ('button') };
const BIG = { s: 140 };

/** @type {Readonly<Record<string, Scene>>} */
export const SCENES = Object.freeze({
  build: { before: [['carousel', 20, 72, BUTTON]], at: [68, 44], after: [['carousel', 20, 72, BUTTON], ['carousel', 68, 42, BIG]] },
  balloon: {
    before: [['need-hungry', 30, 24, { as: 'balloon' }], ['face-rabbit', 30, 66, BIG], ['plain', 80, 20]],
    at: [30, 24],
    after: [['face-rabbit', 62, 66, BIG], ['back', 24, 20]],
  },
  sun: {
    before: [['', 50, 40, { as: 'line' }], ['plain', 76, 40, BIG]],
    from: [76, 40],
    at: [24, 40],
    after: [['', 50, 40, { as: 'line' }], ['plain', 24, 40, BIG]],
  },
  faster: {
    before: [['fast', 32, 44, BUTTON], ['pause', 68, 44, BUTTON]],
    at: [32, 44],
    after: [['fast', 32, 44, { as: 'pressed' }], ['pause', 68, 44, BUTTON]],
  },
  follow: { before: [['face-rabbit', 56, 46, BIG]], at: [56, 46], after: [['face-rabbit', 50, 56, { s: 200 }], ['eye', 50, 16]] },
  look: {
    before: [['tree', 58, 40, BIG], ['carousel', 82, 56, BIG]], from: [74, 74], at: [30, 74],
    after: [['tree', 18, 40, BIG], ['carousel', 42, 56, BIG], ['icecream', 80, 46, BIG]],
  },
  undo: { before: [['tree', 58, 36, BIG], ['undo', 20, 72, BUTTON]], at: [20, 72], after: [['undo', 20, 72, BUTTON]] },
  change: {
    before: [['carousel', 50, 40, BIG]], at: [50, 40],
    after: [['carousel', 50, 30, BIG], ['move', 30, 76, BUTTON], ['bin', 70, 76, BUTTON]],
  },
  photo: { before: [['photo', 80, 28, BUTTON], ['carousel', 36, 48, BIG]], at: [80, 28], after: [['bag', 80, 28, BUTTON], ['carousel', 36, 48, BIG]] },
  cart: {
    before: [['rides', 24, 66, BUTTON], ['3', 36, 52, { as: 'count' }], ['cart', 72, 40, BIG]],
    at: [24, 66],
    after: [['rides', 24, 66, BUTTON], ['3', 36, 52, { as: 'count' }], ['carousel', 66, 32], ['swing-boat', 66, 70]],
  },
  path: { before: [['path', 16, 76, BUTTON]], from: [30, 46], at: [78, 46], after: [['path', 16, 76, BUTTON], ['', 54, 46, { as: 'line' }]] },
  coaster: { before: [['track', 16, 76, BUTTON]], from: [36, 40], at: [72, 62], after: [['track', 16, 76, BUTTON], ['coaster', 58, 42, { s: 220 }]] },
  clouds: {
    before: [['cloud', 62, 34, { s: 180 }], ['heart', 22, 74]], at: [22, 74],
    after: [['heart', 42, 48], ['heart', 58, 40], ['heart', 74, 52]],
  },
  bench: {
    before: [['bench', 20, 62, BIG], ['friend', 20, 34], ['icecream', 74, 46, BIG]], from: [20, 34], at: [74, 46],
    after: [['bench', 20, 62, BIG], ['icecream', 74, 46, BIG], ['friend', 74, 20]],
  },
  weather: { before: [['need-hot', 36, 32, BIG], ['tree', 82, 72, BUTTON]], at: [62, 54], after: [['tree', 36, 40, { s: 190 }], ['tree', 82, 72, BUTTON]] },
  feast: {
    before: [['feast', 18, 74, BUTTON], ['carousel', 60, 46, BIG]],
    at: [60, 46],
    after: [['feast', 18, 74, BUTTON], ['carousel', 60, 46, BIG], ['christmas', 80, 34]],
  },
  train: { before: [['', 56, 46, { as: 'ring' }]], from: [34, 46], at: [78, 46], after: [['', 56, 46, { as: 'ring' }], ['train', 56, 18, BIG]] },
  water: { before: [['', 56, 48, { as: 'ring' }]], from: [34, 48], at: [78, 48], after: [['sea', 56, 48, { s: 200 }]] },
});

/** @param {Draw} picture @returns {(bit: Bit) => HTMLElement} */
const part = (picture) => ([name, x, y, how = {}]) => {
  const kind = how.as ?? 'plain';
  const node = el('span', { class: `guide-bit guide-bit--${kind}` });
  node.style.left = `${x}%`;
  node.style.top = `${y}%`;
  if (how.s) node.style.setProperty('--size', String(how.s / 100));
  if (kind === 'count') node.textContent = name;
  else if (name) node.append(picture(name));
  return node;
};

const finger = (className) => el('span', { class: `guide-finger ${className}` }, [icon('hand', 'play')]);

/** @param {HTMLElement} node @param {Scene} scene */
function way(node, { from, at }) {
  const [x0, y0] = from ?? [at[0] + 16, at[1] + 30];
  for (const [name, value] of Object.entries({ x0, y0, x1: at[0], y1: at[1] })) node.style.setProperty(`--${name}`, `${value}%`);
}

/**
 * @param {string} id a topic
 * @param {{ picture: Draw, calm: boolean, free?: boolean, words: { before: string, after: string } }} how `words`: over the
 * two still pictures. `free`: the free island, where nothing is counted
 * @returns {HTMLElement} it says nothing that the line under it does not, so it is hidden from a screen reader
 */
export function demo(id, { picture, calm, free, words }) {
  const counted = (things) => things.filter(([, , , how]) => !free || how?.as !== 'count');
  const scene = { ...SCENES[id], before: counted(SCENES[id].before), after: counted(SCENES[id].after) };
  const bits = part(picture);
  if (calm) {
    const still = (things, label, hand) => {
      const stage = el('span', { class: 'guide-stage' }, [...things.map(bits), ...(hand ? [finger('guide-finger--still')] : [])]);
      way(stage, scene);
      return el('span', { class: 'guide-still' }, [stage, el('span', { class: 'guide-when', text: label })]);
    };
    return el('div', { class: 'guide-demo guide-demo--still', 'aria-hidden': 'true', 'data-demo': id },
      [still(scene.before, words.before, true), icon('next', 'play'), still(scene.after, words.after, false)]);
  }
  const stage = el('span', { class: `guide-stage${scene.from ? ' guide-stage--drag' : ''}` }, [
    el('span', { class: 'guide-scene guide-scene--before' }, scene.before.map(bits)),
    el('span', { class: 'guide-scene guide-scene--after' }, scene.after.map(bits)),
    finger('guide-finger--moves'),
  ]);
  way(stage, scene);
  return el('div', { class: 'guide-demo', 'aria-hidden': 'true', 'data-demo': id }, [stage]);
}
