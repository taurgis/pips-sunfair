/**
 * @file Every drawing of the play screen, on one grid of 48 by 48 with the ink of the series round it. The
 * markup is our own and fixed; nothing from outside goes into it.
 */
import themes from '../themes.js';
import follow, { faceOf } from './follow.js';
import green from './green.js';
import needs from './needs.js';
import rides from './rides.js';
import screen from './screen.js';
import things from './things.js';
import wishes from './wishes.js';

const SVG = 'http://www.w3.org/2000/svg';

/** A need is `need-<need>`: the toilet one has to go to is not the toilet that is put down. The other names do not clash. */
export const PICTURES = Object.freeze({
  ...screen, ...things, ...green, ...rides, ...themes, ...follow, ...wishes,
  ...Object.fromEntries(Object.entries(needs).map(([need, drawing]) => [`need-${need}`, drawing])),
});

/**
 * @param {string} name an unknown name gives a parcel
 * @param {string} [extra] class names
 */
export function picture(name, extra = '') {
  const svg = document.createElementNS(SVG, 'svg');
  const known = Object.prototype.hasOwnProperty.call(PICTURES, name) ? name : 'gift';
  const attributes = {
    viewBox: '0 0 48 48', class: `play-picture ${extra}`.trim(), 'aria-hidden': 'true', focusable: 'false', 'data-picture': known,
    fill: 'none', stroke: '#173f45', 'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  };
  for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value);
  svg.innerHTML = PICTURES[known];
  return svg;
}

/** The face of a visitor, as it walks in the park: its kind, what it wears and in which paint. */
export function face(animal, look, paint) {
  const svg = picture('eye', 'follow-face-of');
  svg.setAttribute('data-picture', `face-${animal}`);
  svg.innerHTML = faceOf(animal, look, paint);
  return svg;
}
