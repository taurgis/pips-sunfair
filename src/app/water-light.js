/**
 * @file What a line of water or grass would do, shown on its tiles while the finger is down, and what a screen reader
 * hears of water and bridges. The tiles stay on their place while the view moves.
 */
import { registerMessages, t } from '../i18n/index.js';
import { tileOf, xyOf } from '../shared/iso.js';
import words from './water.messages.js';
import './water.css';

/** @typedef {import('./game.js').Desk} Desk */

registerMessages('water', words);

const SVG = 'http://www.w3.org/2000/svg';
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** The word for what lies on this tile: a bridge, water or nothing. @param {any} state @param {number} tile */
export function wordAt(state, tile) {
  const wet = state.water?.get(tile);
  if (!wet || wet.until !== undefined) return '';
  const path = state.paths.get(tile);
  return path && path.until === undefined ? 'bridge' : 'water';
}

/** One region for each play screen, so that it is there before it is spoken into. */
const regions = new WeakMap();

/** @param {Desk} desk @param {string} word of water.messages.js, or nothing */
export function announce(desk, word) {
  const root = desk.ui?.root;
  if (!root?.append || !word) return;
  let node = regions.get(root);
  if (!node) {
    node = document.createElement('p');
    node.setAttribute('class', 'water-said');
    node.setAttribute('role', 'status');
    node.setAttribute('aria-live', 'polite');
    root.append(node);
    regions.set(root, node);
  }
  node.textContent = t(`water.${word}`);
}

/** The word of the tile the keyboard's marker stands on. @param {Desk} desk @param {[number, number]} tile x and y */
export const announceAt = (desk, [x, y]) => announce(desk, wordAt(desk.park.state, tileOf(x, y)));

/** The tiles of what would come, over the park. @param {Desk} desk */
export function createWaterLight(desk) {
  /** @type {{ node: Element, path: Element, tiles: number[] }|null} */
  let shown = null;
  let frame = 0;

  function paint() {
    const d = shown.tiles.map((tile) => {
      const [x, y] = xyOf(tile);
      return `M${CORNERS.map(([a, b]) => desk.painter.toScreen(x + a, y + b).map(Math.round).join(' ')).join('L')}Z`;
    }).join('');
    shown.path.setAttribute('d', d);
  }

  function follow() {
    frame = 0;
    if (!shown) return;
    paint();
    frame = window.requestAnimationFrame(follow);
  }

  function hide() {
    shown?.node.remove();
    shown = null;
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  }

  return {
    hide,
    /** @param {number[]} tiles @param {'water'|'dry'} kind */
    show(tiles, kind) {
      const root = desk.ui?.root;
      if (!tiles.length || !root?.prepend) {
        hide();
        return;
      }
      if (!shown) {
        const node = document.createElementNS(SVG, 'svg');
        node.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(SVG, 'path');
        node.append(path);
        root.prepend(node);
        shown = { node, path, tiles };
      }
      shown.node.setAttribute('class', `water-light water-light--${kind}`);
      shown.tiles = tiles;
      if (!frame) follow();
      else paint();
    },
  };
}
