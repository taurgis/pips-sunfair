/**
 * @file The one picture flows into the other when the child gets on and off: what the canvas shows now is laid over it
 * and fades, while underneath the next picture is already drawn. The park's pictures and the ride's live shapes are not
 * quite alike (docs/progress/RS.md), and from one frame to the next that was a jump.
 */
import { el } from '../ui/base/dom.js';

/** So long the picture on top takes to go, in seconds (along.css). */
export const FLOW = 0.4;

/**
 * Takes what the canvas holds. Only right after a draw, in the same turn of the browser: later it holds nothing.
 * @param {HTMLCanvasElement} canvas
 * @returns {{ go(): void, drop(): void }} `go`: from the next frame on it fades, and is taken away
 */
export function layOver(canvas) {
  const over = /** @type {HTMLCanvasElement} */ (el('canvas', { class: 'along-flow', 'aria-hidden': 'true' }));
  over.width = canvas.width;
  over.height = canvas.height;
  over.getContext('2d')?.drawImage(canvas, 0, 0);
  const { left, top, width, height } = canvas.getBoundingClientRect();
  Object.assign(over.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
  canvas.after(over);
  // Its memory is given back at once, not when the browser next looks.
  const drop = () => {
    over.width = 0;
    over.remove();
  };
  return {
    go() {
      window.requestAnimationFrame(() => {
        over.classList.add('along-flow--gone');
        window.setTimeout(drop, FLOW * 1000 + 100);
      });
    },
    drop,
  };
}
