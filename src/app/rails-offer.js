/**
 * @file A line that finds no room while another would do (core/train offers it in the answer; for a coaster other
 * places are tried one by one): that other line lies there as a ghost with a button, "it fits like this", and a tap on
 * the button or on the ghost lays just that.
 */
import { readTrain } from '../core/train/index.js';
import { t } from '../i18n/index.js';

/** @typedef {import('./game.js').Desk} Desk */

const CHECK = 'M5 12.5l4.5 4.5L19 7.5';
/** The button stays clear of the edges, the sun's arc above, the column at the right, and Pip's words and the strip. */
const EDGE = { left: 12, right: 88, top: 132, bottom: 340 };
/** How far the button stands above the rails, in pixels. */
const ABOVE = 40;
/** Pictures between two looks for the best place: the view still glides while the offer comes. */
const AGAIN = 20;
/** Half the height of the button. */
const HALF = 28;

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
 *   light: (rails: any) => void, lay: (line: [number, number][]) => void, see: (rails: any) => void,
 *   what?: (line: [number, number][]) => import('../contracts.js').Ask,
 *   found?: (answer: any) => any, read?: (rails: any) => any }} hands `light`: shows these rails as the ghost, or none;
 *   `see`: brings all of them into view; `what`: the question for a line; `found`: the rails in its answer; `read`:
 *   where they lie (`line`, with `x`, `y`, `n` and for a coaster `h`). Without those three it is the little train.
 */
export function createOffer(desk, {
  steps, light, lay, see, what = (line) => ({ do: 'train', line }), found = (answer) => answer.ok && answer.train,
  read = (train) => readTrain(train, desk.park.state.paths),
}) {
  /** @type {{ line: [number, number][], rails: any, node: any, near: [number, number], k: number, age: number }|null} */
  let shown = null;
  let waiting = false;
  let frame = 0;

  /** Where the button would stand by point `k` of the offered line, inside the clear part of the screen. */
  function beside(k, half) {
    const { line } = shown.rails;
    const [x, y] = desk.painter.toScreen(line.x[k % line.x.length], line.y[k % line.x.length], line.h?.[k % line.x.length] ?? 0);
    const left = clamp(x, EDGE.left + half, window.innerWidth - EDGE.right - half);
    const top = clamp(y - ABOVE, EDGE.top, Math.max(EDGE.top, window.innerHeight - EDGE.bottom));
    return { left, top, off: Math.hypot(left - x, top - (y - ABOVE)) };
  }

  /** No giant behind the button: nobody so large and dear is covered. */
  const clear = ({ left, top }, half) => [[0, 0], [-half, -HALF], [half, -HALF], [-half, HALF], [half, HALF]]
    .every(([dx, dy]) => desk.view.hit(left + dx, top + dy).kind !== 'giant');

  /** The point of the offered line whose button is nearest to where the child drew, and covers no giant. */
  function choose(half) {
    const [cx, cy] = desk.painter.toScreen(...shown.near);
    const spots = [];
    for (let k = 0; k <= shown.rails.line.n; k += 4) {
      const spot = beside(k, half);
      // One that stands away from its line counts for less than one that stands by it.
      spots.push({ k, spot, score: Math.hypot(spot.left - cx, spot.top - cy) + 3 * spot.off });
    }
    spots.sort((a, b) => a.score - b.score);
    return (spots.find(({ spot }) => clear(spot, half)) ?? spots[0]).k;
  }

  /** By the offered line, wherever the view goes. */
  function follow() {
    frame = 0;
    if (!shown) return;
    const half = (shown.node.offsetWidth || 190) / 2;
    if (shown.age++ % AGAIN === 0) shown.k = choose(half);
    const { left, top } = beside(shown.k, half);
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
    /**
     * Works out the rails of this line and offers them, if they can be.
     * @param {[number, number][]} line @param {[number, number]} near where the child drew, in tiles
     * @param {(offered: boolean) => void} told
     * @param {[number, number][][]} [more] lines to try after this one, if it cannot be
     */
    make(line, near, told, more = []) {
      waiting = true;
      steps.want(what(line), (answer) => {
        if (!waiting) return;
        waiting = false;
        const rails = found(answer);
        if (!rails) {
          if (more.length) this.make(more[0], near, told, more.slice(1));
          else told(false);
          return;
        }
        const node = button();
        node.addEventListener('click', take);
        desk.ui.root?.append?.(node);
        shown = { line, rails: read(rails), node, near, k: 0, age: 0 };
        light(rails);
        see(shown.rails);
        told(true);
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
