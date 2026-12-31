/**
 * @file The small moving picture on each card of the book: what the finger does, made of the hand, the pictures of the tray
 * and the buttons, moved by guide.css. What is dragged goes along with the finger: the sun, the park, or the line that it
 * draws. In calm motion it is two still pictures beside each other: the finger half way, and after.
 */
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

/** The drawings of the play screen, handed in: a part of ui/ does not reach into another. @typedef {(name: string) => Element} Draw */

/**
 * A part of a scene, placed by its middle in percent of the stage. `as`: a round button, a button that is pressed in, or
 * a number. `s`: how large, in percent of the usual size.
 * @typedef {[string, number, number, { as?: 'button'|'pressed'|'balloon'|'count', s?: number }?]} Bit
 */
/**
 * Without `drag` the finger taps at `at`, and `before` gives way to `after`. With it the finger takes something along from
 * `from` to `at`: the sun, the park, a straight line or a round that it draws. Then `before` stays, and `after` comes when
 * the finger is there. `gone`: the line that was drawn makes place for what comes.
 * @typedef {{ before: Bit[], after: Bit[], from?: [number, number], at?: [number, number],
 *   drag?: 'sun'|'park'|'line'|'round', gone?: boolean }} Scene
 */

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
  sun: { before: [], after: [], drag: 'sun', from: [62, 40], at: [24, 40] },
  faster: {
    before: [['fast', 32, 44, BUTTON], ['pause', 68, 44, BUTTON]],
    at: [32, 44],
    after: [['fast', 32, 44, { as: 'pressed' }], ['pause', 68, 44, BUTTON]],
  },
  follow: { before: [['face-rabbit', 56, 46, BIG]], at: [56, 46], after: [['face-rabbit', 50, 56, { s: 200 }], ['eye', 50, 16]] },
  look: { before: [['tree', 58, 40, BIG], ['carousel', 82, 56, BIG], ['icecream', 124, 46, BIG]], after: [], drag: 'park', from: [74, 74], at: [30, 74] },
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
  path: { before: [['path', 16, 76, BUTTON]], after: [], drag: 'line', from: [30, 46], at: [80, 46] },
  coaster: { before: [['track', 16, 76, BUTTON]], after: [['coaster', 58, 42, { s: 220 }]], drag: 'round', gone: true },
  clouds: {
    before: [['cloud', 62, 34, { s: 180 }], ['heart', 22, 74]], at: [22, 74],
    after: [['heart', 42, 48], ['heart', 58, 40], ['heart', 74, 52]],
  },
  bench: {
    before: [['bench', 20, 62, BIG], ['friend', 20, 34], ['icecream', 74, 46, BIG]], at: [74, 46],
    after: [['bench', 20, 62, BIG], ['icecream', 74, 46, BIG], ['friend', 74, 20]],
  },
  weather: { before: [['need-hot', 36, 32, BIG], ['tree', 82, 72, BUTTON]], at: [62, 54], after: [['tree', 36, 40, { s: 190 }], ['tree', 82, 72, BUTTON]] },
  feast: {
    before: [['feast', 18, 74, BUTTON], ['carousel', 60, 46, BIG]],
    at: [60, 46],
    after: [['feast', 18, 74, BUTTON], ['carousel', 60, 46, BIG], ['christmas', 80, 34]],
  },
  train: { before: [['track', 16, 76, BUTTON]], after: [['train', 58, 19, BIG]], drag: 'round' },
  water: { before: [['path', 16, 76, BUTTON]], after: [['sea', 58, 42, { s: 200 }]], drag: 'round' },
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

/** The way of a finger that taps. @param {HTMLElement} node @param {Scene} scene */
function way(node, { at }) {
  for (const [name, value] of Object.entries({ x0: at[0] + 16, y0: at[1] + 30, x1: at[0], y1: at[1] })) node.style.setProperty(`--${name}`, `${value}%`);
}

/** The stage in its own pixels (guide.css), and the round that is drawn on it: clockwise from its left. */
const STAGE = [260, 148];
const ROUND = { x: 150, y: 62, rx: 52, ry: 34 };
/** So many steps the finger takes over a line (guide.css moves it over as many), and so many the line is drawn with. */
const STEPS = 12;
const SMOOTH = 4 * STEPS;

/** @param {[number, number][]} points @returns {number[]} how far along the line each of them is */
const lengths = (points) => points.reduce((far, [x, y], i) => [...far, i ? far[i - 1] + Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0], []);

/**
 * The points that a line goes through, in the pixels of the stage, all equally far apart: the line grows at the same pace
 * as the finger goes.
 * @param {Scene} scene @param {number} [steps] how many there are, less the first @returns {[number, number][]}
 */
export function pencil({ drag, from, at }, steps = STEPS) {
  if (drag === 'line') {
    const along = (i, k) => ((from[k] + ((at[k] - from[k]) * i) / steps) * STAGE[k]) / 100;
    return Array.from({ length: steps + 1 }, (_, i) => /** @type {[number, number]} */ ([along(i, 0), along(i, 1)]));
  }
  const fine = Array.from({ length: 1441 }, (_, i) => {
    const turn = Math.PI * (1 + i / 720);
    return /** @type {[number, number]} */ ([ROUND.x + ROUND.rx * Math.cos(turn), ROUND.y + ROUND.ry * Math.sin(turn)]);
  });
  const far = lengths(fine);
  return Array.from({ length: steps + 1 }, (_, i) => fine[far.findIndex((here) => here >= (far[far.length - 1] * i) / steps - 1e-6)]);
}

const percent = ([x, y]) => [(x / STAGE[0]) * 100, (y / STAGE[1]) * 100];

/** @param {HTMLElement} node @param {[number, number]} at in percent */
function put(node, [x, y]) {
  node.style.left = `${x}%`;
  node.style.top = `${y}%`;
  return node;
}

/** The line that the finger has drawn so far. @param {string} drag @param {[number, number][]} points */
function drawn(drag, points) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [name, value] of Object.entries({ class: `guide-trace guide-trace--${drag}`, viewBox: `0 0 ${STAGE.join(' ')}`, preserveAspectRatio: 'none' })) {
    svg.setAttribute(name, value);
  }
  // A path has an edge: the same line twice, the lower one wider.
  for (let i = 0; i < (drag === 'line' ? 2 : 1); i++) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    line.setAttribute('points', points.map((point) => point.map((value) => value.toFixed(1)).join(',')).join(' '));
    svg.append(line);
  }
  return svg;
}

/** The sun's bar as at the top of the play screen, with the moon at its end, and the sun on it. */
function sunBar(picture, x) {
  const knob = put(el('span', { class: 'guide-knob' }), [x, SCENES.sun.from[1]]);
  return [el('span', { class: 'guide-bar' }, [el('span', { class: 'guide-moon' }, [picture('night')])]), knob];
}

/**
 * A stage on which the finger takes something along. `still`: none while it moves, else the first picture, with the finger
 * half way, or the last one.
 * @param {Scene} scene @param {Draw} picture @param {'before'|'after'} [still]
 */
function taken(scene, picture, still) {
  const bits = part(picture);
  const { drag, from, at } = scene;
  const stage = el('span', { class: `guide-stage guide-stage--${drag}${still ? '' : ' guide-stage--moves'}` });
  let hand = from;
  if (drag === 'sun') stage.append(...sunBar(picture, still === 'after' ? at[0] : from[0]));
  if (drag === 'park') stage.append(el('span', { class: `guide-world${still === 'after' ? ' guide-world--pushed' : ''}` }, scene.before.map(bits)));
  if (drag === 'line' || drag === 'round') {
    const line = pencil(scene, SMOOTH);
    const half = line.slice(0, SMOOTH / 2 + 1);
    if (!(still === 'after' && scene.gone)) stage.append(drawn(drag, still === 'before' ? half : line));
    pencil(scene).map(percent).forEach(([x, y], i) => {
      stage.style.setProperty(`--q${i}x`, `${x.toFixed(2)}%`);
      stage.style.setProperty(`--q${i}y`, `${y.toFixed(2)}%`);
    });
    stage.style.setProperty('--len', (still ? 0 : lengths(line)[SMOOTH]).toFixed(1));
    hand = /** @type {[number, number]} */ (percent((still ? half : line.slice(0, 1)).at(-1)));
  }
  if (drag !== 'park') stage.append(...scene.before.map(bits));
  if (still !== 'before' && scene.after.length) stage.append(el('span', { class: 'guide-done' }, scene.after.map(bits)));
  if (still !== 'after') stage.append(put(finger(still ? '' : 'guide-finger--takes'), hand));
  return stage;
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
    const still = (when, label) => {
      let stage;
      if (scene.drag) stage = taken(scene, picture, when);
      else {
        stage = el('span', { class: 'guide-stage' }, [...scene[when].map(bits), ...(when === 'before' ? [finger('guide-finger--still')] : [])]);
        way(stage, scene);
      }
      return el('span', { class: 'guide-still' }, [stage, el('span', { class: 'guide-when', text: label })]);
    };
    return el('div', { class: 'guide-demo guide-demo--still', 'aria-hidden': 'true', 'data-demo': id },
      [still('before', words.before), icon('next', 'play'), still('after', words.after)]);
  }
  let stage;
  if (scene.drag) stage = taken(scene, picture);
  else {
    stage = el('span', { class: 'guide-stage' }, [
      el('span', { class: 'guide-scene guide-scene--before' }, scene.before.map(bits)),
      el('span', { class: 'guide-scene guide-scene--after' }, scene.after.map(bits)),
      finger('guide-finger--moves'),
    ]);
    way(stage, scene);
  }
  return el('div', { class: 'guide-demo', 'aria-hidden': 'true', 'data-demo': id }, [stage]);
}
