/**
 * @file Rails that were drawn over water that is too small for a splash (docs/loops.md): the pond ripples for a moment,
 * with a picture that says it may be bigger. A ferry that found no water shows the same where a lake would give it a
 * splash (docs/rides/moon-ferry.md). A picture and no words; in calm it lies still. It stays with its place while the
 * view moves.
 */
import { lakePlace, smallPond } from '../core/coaster/index.js';
import { waterOn } from '../shared/first-days.js';
import { inIsland, tileOf } from '../shared/iso.js';
import { el } from '../ui/base/dom.js';
import './coaster-pond.css';

const SHOWN = 4500; // ms
const SVG = 'http://www.w3.org/2000/svg';
/** A small pond, and an arrow to each side of it: it may grow. */
const DRAWN = [
  ['coaster-pond__water', 'M17 21c3-4 12-4 15 0s1 9-7 9-11-5-8-9z'],
  ['coaster-pond__arrows', 'M13 17L6 10M6 16v-6h6M35 17l7-7M36 10h6v6M13 31l-7 7M6 32v6h6M35 31l7 7M36 38h6v-6'],
];

function picture() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('class', 'line-art');
  for (const [name, d] of DRAWN) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('class', name);
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/**
 * @param {import('./game.js').Desk} desk
 * @param {import('../contracts.js').Track} track the coaster that was just drawn
 * @param {(call: () => void) => void} frame
 */
export function showSmallPond(desk, track, frame, now = () => performance.now()) {
  const { water, day, island } = desk.park.state;
  const spot = water && (smallPond(track, (tx, ty) => inIsland(tx, ty) && water.has(tileOf(tx, ty)))
    ?? (track.sort === 'ferry' && waterOn(day, island) ? lakePlace(track) : null));
  const root = globalThis.document?.body;
  if (!spot || !root?.append) return;
  const node = el('div', { class: 'coaster-pond', 'aria-hidden': 'true' });
  const sign = el('span', { class: 'coaster-pond__sign' });
  sign.append(picture());
  node.append(el('i'), el('i'), sign);
  root.append(node);
  const gone = now() + SHOWN;
  const follow = () => {
    if (now() > gone) {
      node.remove();
      return;
    }
    const [x, y] = desk.painter.toScreen(spot[0], spot[1], 0);
    node.style.transform = `translate(${x}px,${y}px)`;
    frame(follow);
  };
  follow();
}
