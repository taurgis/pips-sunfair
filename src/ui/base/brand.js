/**
 * @file Pip and the name of the game on a screen. index.html holds both drawings once (`npm run images` writes them
 * there, from tools/brand/art.mjs); this only points at them.
 */

import './brand.css';
import { t } from '../../i18n/index.js';
import { el } from './dom.js';
import './register.js';

const SVG = 'http://www.w3.org/2000/svg';

/** The part of each drawing that is filled, as in tools/brand/art.mjs. */
export const BOXES = { pip: '-6 -12 132 136', name: '-10 -14 965 284' };

/** @param {string} box @param {string} id @param {string} className */
function drawing(box, id, className) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', box);
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', `#${id}`);
  svg.append(use);
  return svg;
}

/** Pip as the sun. */
export const pipEmblem = () => drawing(BOXES.pip, 'pip-emblem', 'brand-emblem');

/** The drawn name, for a heading, with its words for a screen reader. */
export const wordmark = () => el('span', { class: 'wordmark', dir: 'ltr' }, [
  /** @type {any} */ (drawing(BOXES.name, 'pip-name', 'wordmark-art')),
  el('span', { class: 'brand-words', text: t('base.gameName') }),
]);
