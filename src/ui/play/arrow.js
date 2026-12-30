/**
 * @file The little arrow over the head of whoever is followed. It lies above the park, so that it is still there when a
 * roof or a ride stands in front, and it is no part of a photo, which is taken of the park.
 */
import './arrow.css';
import { isCalm } from '../base/calm.js';

const SVG = 'http://www.w3.org/2000/svg';
/** A soft point downwards: ink inside, a light edge round it. */
const SHAPE = '<path d="M6 7q0-4 4-4h12q4 0 4 4 0 2-2 5l-5 9q-3 5-6 0l-5-9q-2-3-2-5z"/>';

function draw() {
  const node = document.createElement('div');
  node.setAttribute('class', 'follow-arrow');
  node.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(SVG, 'svg');
  for (const [name, value] of Object.entries({ viewBox: '0 0 32 30', focusable: 'false', 'stroke-linejoin': 'round' })) svg.setAttribute(name, value);
  svg.innerHTML = SHAPE;
  node.append(svg);
  return node;
}

/**
 * @param {() => (Element|null|undefined)} where it is put, found when it is first needed
 * @param {string} [extra] a class name
 * @returns {(point: [number, number]|null) => void} the point on the screen that it points at, or null to take it away
 */
export function createArrow(where, extra = '') {
  /** @type {HTMLElement|null} */
  let node = null;
  let shown = '';
  return (point) => {
    const at = point ? `translate(${Math.round(point[0])}px, ${Math.round(point[1])}px)` : '';
    if (at === shown) return;
    const root = at ? where() : null;
    if (at && !root) return;
    shown = at;
    if (!at) {
      node?.remove();
      node = null;
      return;
    }
    if (!node) {
      node = draw();
      // Calm: it stands still.
      node.setAttribute('class', `follow-arrow ${isCalm() ? 'follow-arrow--still' : ''} ${extra}`.trim().replace('  ', ' '));
      root.append(node);
    }
    node.style.transform = at;
  };
}
