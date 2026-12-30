/**
 * @file What fingers and keys need to see on top of the park: the tiles that a place will take, the marker of the
 * keyboard, the buttons of what is chosen, and the bin that asks for the second tap on a tile of path. All stay on their
 * place in the park while the view moves.
 */
import { placeTools } from './tools-place.js';

const SVG = 'http://www.w3.org/2000/svg';
/** A bin with its lid off the rim: readable from its shape. */
const BIN = 'M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5';
/** Round and back to itself; to all four sides. */
const TURN = 'M19.5 9A8 8 0 0 0 5.2 7.6M4.5 3.5v4.6h4.6M4.5 15a8 8 0 0 0 14.3 1.4M19.5 20.5v-4.6h-4.6';
const MOVE = 'M12 3v18M3 12h18M9.3 5.7L12 3l2.7 2.7M9.3 18.3L12 21l2.7-2.7M5.7 9.3L3 12l2.7 2.7M18.3 9.3L21 12l-2.7 2.7';
/** Somebody's head over the car of a ride, on two wheels. */
const RIDE = 'M9 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3.5 12.5h17l-2 5h-13zM8 20.5h.01M16 20.5h.01';
/** The pictures of the buttons of what is chosen. */
const TOOLS = { along: RIDE, turn: TURN, move: MOVE, remove: BIN, tale: '' };
/** What moves over the park and the buttons of what is chosen never cover: hills' handles and a guest's thought. */
const ALSO = ['.coaster-handle', '.guest-thought'];

function drawing(path) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'line-art');
  const line = document.createElementNS(SVG, 'path');
  line.setAttribute('d', path);
  svg.append(line);
  return svg;
}

const joined = (points) => points.map((point) => point.join(',')).join(' ');

/** A point on the way from one to the other. */
const between = ([x1, y1], [x2, y2], k) => [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k];

/** So far along the two sides at the back the edge round what is chosen goes: the rest lies behind it. */
const BACK = 0.22;

/** The edge round what is chosen, in front of it: a line right over a ride would seem to be a part of it. */
function front(points) {
  // The view may be turned: the corner lowest on the screen is the one in front.
  const low = points.reduce((best, point, i) => (point[1] > points[best][1] ? i : best), 0);
  const [left, near, right, far] = [3, 0, 1, 2].map((i) => points[(low + i) % 4]);
  return joined([between(left, far, BACK), left, near, right, between(right, far, BACK)]);
}

/** A slanting cross along the tiles: from corner to corner it would be an upright plus, like arrows to push with. */
function crossOf([a, b, c, d]) {
  const [ab, bc, cd, da] = [between(a, b, 0.5), between(b, c, 0.5), between(c, d, 0.5), between(d, a, 0.5)];
  return [[ab, cd], [bc, da]].map(([from, to]) => `M${between(from, to, 0.22)}L${between(from, to, 0.78)}`).join('');
}

/**
 * The edge twice, dark under light, and where it does not fit a cross on every tile that is in the way, or one over all
 * of it when it is not a tile that is.
 */
function outline(node, corners, blocked = []) {
  const cross = (blocked.length ? blocked : [corners]).map(crossOf).join('');
  const tiles = blocked.map((tile) => `M${tile.join('L')}Z`).join('');
  for (const part of node.children) {
    if (part.tagName === 'polyline') part.setAttribute('points', front(corners));
    else if (part.tagName === 'path') part.setAttribute('d', part.getAttribute('class') === 'mark-lot-blocked' ? tiles : cross);
    else part.setAttribute('points', joined(corners));
  }
}

/** A part of a mark: a shape with a class. */
function shape(tag, name) {
  const node = document.createElementNS(SVG, tag);
  node.setAttribute('class', name);
  return node;
}

/** The boxes of what is there of these, under `root`. @param {any} root */
const boxesOf = (root) => ALSO.flatMap((name) => [...(root?.querySelectorAll?.(name) ?? [])])
  .map((node) => node.getBoundingClientRect?.()).filter((box) => box && box.width && box.height);

/**
 * Where no button of the play screen is, as it tells (ui/play/free.js).
 * @typedef {{ taken(): import('./tools-place.js').Box[],
 *   spot(want: [number, number], reach: { left: number, right: number, up: number, down: number }): [number, number] }} Free
 */

/**
 * @param {() => HTMLElement|null|undefined} parent where the marks go: the play screen
 * @param {() => Free|null} [free]
 */
export function createMarks(parent, free = () => null) {
  /** @type {{ node: Element, at: () => [number, number][] }|null} */
  let cursor = null;
  /** @type {{ node: Element, at: () => [number, number][], blocked?: () => [number, number][][] }|null} */
  let lot = null;
  /** @type {{ node: Element, at: () => [number, number][] }|null} */
  let over = null;
  /** @type {{ node: HTMLElement, at: () => [number, number] }|null} */
  let bin = null;
  /** @type {{ node: HTMLElement, box: () => import('./tools-place.js').Box }|null} */
  let tools = null;
  let frame = 0;

  /** Every frame while something shows: the view may be pushed or may follow somebody. */
  function follow() {
    frame = 0;
    if (cursor) cursor.node.firstElementChild?.setAttribute('points', joined(cursor.at()));
    if (lot) outline(lot.node, lot.at(), lot.blocked?.());
    if (over) outline(over.node, over.at());
    if (bin) {
      const [wide, high] = [bin.node.offsetWidth || 64, bin.node.offsetHeight || 64];
      const want = bin.at();
      // It stands on its point.
      const [left, top] = free()?.spot(want, { left: wide / 2, right: wide / 2, up: high, down: 0 }) ?? want;
      bin.node.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px) translate(-50%, -100%)`;
    }
    if (tools) {
      const { offsetWidth: wide, offsetHeight: high } = tools.node;
      const avoid = [...(free()?.taken() ?? []), ...boxesOf(parent())];
      const [x, y] = placeTools(tools.box(), [wide, high], [window.innerWidth, window.innerHeight], avoid);
      tools.node.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
    if (cursor || lot || over || bin || tools) frame = window.requestAnimationFrame(follow);
  }

  function add(node) {
    parent()?.append?.(node);
  }

  function start() {
    if (!frame) follow();
  }

  /**
   * Four corners on the screen: whole and green where it fits, broken, red and crossed where not. `bare`: round what is
   * chosen, so nothing is filled.
   */
  function edge(at, fits, bare = false, blocked = undefined) {
    if (!at || !parent()?.prepend) return null;
    const node = shape('svg', fits ? `mark-lot${bare ? ' mark-lot--bare' : ''}` : 'mark-lot mark-lot--full');
    node.setAttribute('aria-hidden', 'true');
    for (const name of ['mark-lot-under', 'mark-lot-edge']) node.append(shape(bare ? 'polyline' : 'polygon', name));
    if (!fits) node.append(shape('path', 'mark-lot-blocked'), shape('path', 'mark-lot-under'), shape('path', 'mark-lot-edge'));
    parent().prepend(node);
    return { node, at, blocked };
  }

  return {
    /**
     * The tiles that a ride or thing would take: green where it fits, red, broken and crossed where not.
     * Behind the buttons of the screen.
     * @param {() => [number, number][]} [at] the four corners on the screen
     * @param {boolean} [fits]
     * @param {boolean} [bare] round what is chosen
     * @param {() => [number, number][][]} [blocked] the corners of each tile that is in the way
     */
    lot(at, fits = true, bare = false, blocked = undefined) {
      lot?.node.remove();
      over?.node.remove();
      over = null;
      lot = edge(at, fits, bare, blocked);
      if (lot) start();
    },
    /** What was asked for cannot be done: the edge shakes once, and not in calm motion. */
    sway() {
      lot?.node.classList.remove('mark-lot--sway');
      // Asked for again while it shakes, it starts anew.
      lot?.node.getBoundingClientRect?.();
      lot?.node.classList.add('mark-lot--sway');
    },
    /**
     * What is in the way up there, such as a low rail: a tile's worth of it is crossed where it hangs, until the next
     * `lot`. @param {[number, number, number?]|undefined} where x, y and height, in tiles
     * @param {(x: number, y: number, height: number) => [number, number]} toScreen
     */
    over(where, toScreen) {
      over?.node.remove();
      over = null;
      if (where?.[2] === undefined) return;
      const [x, y, high] = where;
      over = edge(() => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => toScreen(x + a, y + b, high)), false);
      if (over) start();
    },
    /** The keyboard stands on this tile, given by its corners on the screen. @param {() => [number, number][]} [at] */
    cursor(at) {
      cursor?.node.remove();
      cursor = null;
      if (!at || !parent()?.append) return;
      const node = document.createElementNS(SVG, 'svg');
      node.setAttribute('class', 'mark-cursor');
      node.setAttribute('aria-hidden', 'true');
      node.append(document.createElementNS(SVG, 'polygon'));
      cursor = { node, at };
      add(node);
      start();
    },
    /**
     * The bin over what may be thrown away.
     * @param {{ at: () => [number, number], label: string, onRemove: () => void }} [what]
     */
    bin(what) {
      bin?.node.remove();
      bin = null;
      if (!what || !parent()?.append) return;
      const node = document.createElement('button');
      node.setAttribute('class', 'mark-bin round-tool');
      node.setAttribute('type', 'button');
      node.setAttribute('data-key', 'bin-it');
      node.setAttribute('aria-label', what.label);
      node.setAttribute('title', what.label);
      node.append(drawing(BIN));
      node.addEventListener('click', what.onRemove);
      bin = { node, at: what.at };
      add(node);
      start();
    },
    /**
     * The buttons of what is chosen, in a row close to it.
     * @param {{ box: () => import('./tools-place.js').Box,
     *   tools: { name: 'along'|'turn'|'move'|'remove'|'tale', label: string, icon?: string, run: () => void }[] }} [what]
     */
    tools(what) {
      tools?.node.remove();
      tools = null;
      if (!what || !parent()?.append) return;
      const node = document.createElement('div');
      node.setAttribute('class', 'mark-tools');
      for (const { name, label, icon, run } of what.tools) {
        const button = document.createElement('button');
        button.setAttribute('class', `mark-tool mark-tool--${name}`);
        button.setAttribute('type', 'button');
        button.setAttribute('data-key', `${name}-it`);
        const words = document.createElement('span');
        words.textContent = label;
        button.append(drawing(icon ?? TOOLS[name]), words);
        button.addEventListener('click', run);
        node.append(button);
      }
      tools = { node, box: what.box };
      // Under the balloons: one that hangs or drifts there is tapped, not the button behind it.
      const balloons = parent().querySelector?.('.play-balloons');
      if (balloons) parent().insertBefore(node, balloons);
      else add(node);
      start();
    },
    dispose() {
      this.tools();
      this.lot();
      this.cursor();
      this.bin();
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
