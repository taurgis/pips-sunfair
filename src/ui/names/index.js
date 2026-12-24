/**
 * @file The name of every ride and thing, as messages `names.<kind>`. One line for each kind.
 */
import { registerMessages } from '../../i18n/index.js';
import carousel from './carousel.js';
import icecream from './icecream.js';

const NAMES = { carousel, icecream };

registerMessages('names', Object.fromEntries(['nl', 'en']
  .map((locale) => [locale, Object.fromEntries(Object.entries(NAMES).map(([kind, name]) => [kind, name[locale]]))])));

/** The message key of the name of a kind. @param {string} kind */
export const nameKey = (kind) => `names.${kind}`;
