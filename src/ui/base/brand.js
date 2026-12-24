/**
 * @file Pip and the name of the game on a screen. index.html holds the drawing once;
 * this only points at it. The name is written in letters until package BR draws it.
 */

import './brand.css';
import { t } from '../../i18n/index.js';
import './register.js';

const SVG = 'http://www.w3.org/2000/svg';

/** The part of the drawing that is filled, as in index.html. */
export const PIP_BOX = '-6 -12 132 136';

/** Pip, as on the app icon. */
export function pipEmblem() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', PIP_BOX);
  svg.setAttribute('class', 'brand-emblem');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', '#pip-emblem');
  svg.append(use);
  return svg;
}

/** The name, for a heading. It reads from left to right everywhere. */
export function wordmark() {
  const name = document.createElement('span');
  name.className = 'wordmark';
  name.dir = 'ltr';
  name.textContent = t('base.gameName');
  return name;
}
