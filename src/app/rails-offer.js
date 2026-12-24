/**
 * @file A line that finds no room while another would do (core/train offers it in the answer): that other line lies
 * there as a ghost with a button, "it fits like this", and a tap on the button or on the ghost lays just that.
 */
import { readTrain } from '../core/train/index.js';
import { t } from '../i18n/index.js';

/** @typedef {import('./game.js').Desk} Desk */

const CHECK = 'M5 12.5l4.5 4.5L19 7.5';
/** The button stays clear of the edges of the screen, of the sun's arc above, the column at the right and the strip. */
const EDGE = { left: 12, right: 88, top: 132, bottom: 230 };
/** How far the button stands above the rails, in pixels. */
const ABOVE = 40;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function button() {
  const node = document.createElement('button');
  node.setAttribute('class', 'rail-offer');
  node.setAttribute('type', 'button');
  node.setAttribute('data-key', 'rail-offer');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const tick = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  tick.setAttribute('d', CHECK);
  svg.append(tick);
  const words = document.createElement('span');
  words.textContent = t('rails.fits');
  node.append(svg, words);
  return node;
}

/**
 * @param {Desk} desk
 * @param {{ steps: ReturnType<typeof import('./building-lines.js').createSteps>,
 *   light: (train: any) => void, lay: (line: [number, number][]) => void, see: (rails: any) => void }} hands
 *   `light`: shows these rails as the ghost, or none; `see`: brings all of them into view
 */
export function createOffer(desk, { steps, light, lay, see }) {
  /** @type {{ line: [number, number][], rails: any, node: any }|null} */
  let shown = null;
  let waiting = false;
  let frame = 0;

  /** Over the highest point of the ghost, wherever the view goes. */
  function follow() {
    frame = 0;
    if (!shown) return;
    const { line } = shown.rails;
    let best = desk.painter.toScreen(line.x[0], line.y[0]);
    for (let k = 1; k <= line.n; k++) {
      const spot = desk.painter.toScreen(line.x[k], line.y[k]);
      if (spot[1] < best[1]) best = spot;
    }
    const half = (shown.node.offsetWidth || 190) / 2;
    const left = clamp(best[0], EDGE.left + half, window.innerWidth - EDGE.right - half);
    const top = clamp(best[1] - ABOVE, EDGE.top, window.innerHeight - EDGE.bottom);
    shown.node.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px) translate(-50%, -50%)`;
    frame = window.requestAnimationFrame(follow);
  }

  function drop() {
    if (!shown && !waiting) return;
    if (waiting) steps.stop();
    waiting = false;
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    shown?.node.remove();
    shown = null;
    light(null);
  }

  function take() {
    if (!shown) return;
    const { line } = shown;
    drop();
    lay(line);
  }

  return {
    drop,
    /** Works out the rails of this line and offers them, if they can be. @param {[number, number][]} line */
    make(line) {
      waiting = true;
      steps.want({ do: 'train', line }, (answer) => {
        if (!waiting) return;
        waiting = false;
        if (!answer.ok || !answer.train) return;
        const node = button();
        node.addEventListener('click', take);
        desk.ui.root?.append?.(node);
        shown = { line, rails: readTrain(answer.train, desk.park.state.paths), node };
        light(answer.train);
        see(shown.rails);
        follow();
      });
    },
    /**
     * A tap on the ghost is a yes too.
     * @param {(rails: any) => boolean} near whether the tap was on these rails @returns {boolean} whether it was laid
     */
    tap(near) {
      if (!shown || !near(shown.rails)) return false;
      take();
      return true;
    },
  };
}
