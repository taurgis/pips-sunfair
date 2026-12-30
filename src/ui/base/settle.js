/** @file One wait for the buttons that have just appeared (pips-engine), for the whole page, so that it hears every tap. */
import { createSettle } from 'pips-engine/ui/play/settle.js';

let page = null;
let settle = null;

/** @returns {ReturnType<typeof createSettle>} */
export function pageSettle() {
  if (settle && page === globalThis.document) return settle;
  page = globalThis.document;
  settle = createSettle(page);
  return settle;
}

/** Some button in `node` still waits. @param {Element} node */
export const settling = (node) => [...node.querySelectorAll('button')].some((button) => button.getAttribute('data-settling') !== null);
