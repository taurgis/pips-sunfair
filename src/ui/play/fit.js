/**
 * @file A tab is as wide as the phone allows, its word as long as the language needs. A word that is too wide gets
 * smaller letters; when the smallest are still too wide, it breaks over two lines. Nothing is ever cut off. A soft hyphen
 * in a long word says where it may break.
 */

/** Smaller than this is not read any more. */
const SMALLEST = 8;

/**
 * How wide the word is and how wide it may be, to the fraction of a pixel: `scrollWidth` rounds, and a word that is
 * half a pixel too wide already ends in dots.
 * @param {HTMLElement} label
 */
function widths(label) {
  const range = document.createRange();
  range.selectNodeContents(label);
  return { word: range.getBoundingClientRect().width, room: label.getBoundingClientRect().width };
}

/**
 * @param {HTMLElement} label the word in a button, as wide as it may be @param {HTMLElement} button
 * @param {number} [smallest] the smallest letters before it goes over two lines
 */
export function fitWord(label, button, smallest = SMALLEST) {
  // Without a page (the tests of the dock) there is nothing to measure.
  if (!label.getBoundingClientRect || !document.createRange) return;
  label.style.fontSize = '';
  label.classList.remove('play-label--two');
  button.classList.remove('play-tab--two');
  // Not on the screen: it is fitted when it comes.
  const { word, room } = widths(label);
  if (!room || word <= room) return;
  const size = Number.parseFloat(getComputedStyle(label).fontSize);
  const fitted = Math.floor((size * room * 2) / word) / 2;
  label.style.fontSize = `${Math.max(smallest, fitted)}px`;
  const now = widths(label);
  if (now.word <= now.room) return;
  label.classList.add('play-label--two');
  // The picture makes way for the second line.
  button.classList.add('play-tab--two');
}

/**
 * Fits the word again whenever its button gets another size: the row comes, the phone turns.
 * @param {HTMLElement} label @param {HTMLElement} button @param {number} [smallest]
 */
export function keepFitted(label, button, smallest) {
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => fitWord(label, button, smallest)).observe(button);
}
