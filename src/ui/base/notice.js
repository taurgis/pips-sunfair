/** @file A full-screen message with a Reload button (pips-engine), with this game's emblem above the words. */

import './register.js';
import { showNotice as notice } from 'pips-engine/ui/base/notice.js';
import { pipEmblem } from './brand.js';

/**
 * @param {string} key message key
 * @param {string} [detail] a small line for a grown-up who is asked what was wrong; not a text to translate
 * @returns {HTMLElement} the notice; remove it to take it away
 */
export const showNotice = (key, detail) => notice(key, { detail, emblem: pipEmblem });
