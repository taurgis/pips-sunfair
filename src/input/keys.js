/**
 * @file The keyboard on the park: the arrows walk a marker over the tiles, Enter or space puts down or picks up,
 * Escape lets go, Delete asks to throw away, R turns, plus and minus zoom. Keys that belong to a button, a slider, a
 * field or a dialog are left alone.
 */

const NAMES = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'enter', ' ': 'enter',
  Escape: 'escape', Delete: 'remove', Backspace: 'remove', r: 'turn', R: 'turn',
  e: 'round', E: 'round', q: 'back-round', Q: 'back-round',
};
const ZOOM = { '+': 1.2, '=': 1.2, '-': 1 / 1.2 };
const ARROWS = new Set(['left', 'right', 'up', 'down']);

const field = (node) => Boolean(node?.isContentEditable) || ['INPUT', 'SELECT', 'TEXTAREA'].includes(node?.tagName);
const pressable = (node) => Boolean(node?.closest?.('button, a, [role="button"]'));

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('../contracts.js').FingerCallbacks} callbacks
 * @param {() => boolean} enabled
 * @param {Window} page
 */
export function createKeys(canvas, callbacks, enabled, page) {
  function keydown(event) {
    if (!enabled() || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (field(event.target) || document.querySelector?.('dialog[open], [aria-modal="true"]')) return;
    const zoom = ZOOM[event.key];
    if (zoom) {
      event.preventDefault();
      callbacks.onZoom(zoom, page.innerWidth / 2, page.innerHeight / 2);
      return;
    }
    const name = NAMES[event.key];
    if (!name || (name === 'enter' && (event.repeat || pressable(event.target)))) return;
    if (name !== 'escape') event.preventDefault();
    // From now on Enter is for the park, not for the button that was pressed last.
    if (ARROWS.has(name)) canvas.focus?.({ preventScroll: true });
    callbacks.onKey?.(name);
  }

  page.addEventListener('keydown', keydown);
  return { dispose: () => page.removeEventListener('keydown', keydown) };
}
