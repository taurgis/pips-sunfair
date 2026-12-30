/**
 * @file The button on a ride to ride along in it (docs/screen.md): round, above the station, until the child has ridden
 * once, and after that above the little train that is open. A chosen ride has it among its own buttons
 * (building-pick.js).
 */
import { t } from '../i18n/index.js';
import { el } from '../ui/base/dom.js';
import { freeOf } from '../ui/play/free.js';
import { picture } from '../ui/play/pictures/index.js';
import { aboard, nearest } from './along-where.js';

/** @typedef {import('./game.js').Desk} Desk */

/** Half its width, and how high over the station it stands, in tiles. */
const HALF = 28;
const HIGH = 2.6;

/**
 * @param {Desk} desk
 * @param {object} own
 * @param {() => boolean} own.quiet something lies on the park that it may not cover, or a ride goes on
 * @param {() => boolean} own.ridden the child has ridden along before
 */
export function createRideHere(desk, { quiet, ridden }) {
  let at = /** @type {import('./along-where.js').Aboard|null} */ (null);
  let node = /** @type {any} */ (null);
  let shown = '';
  /** A finger lies on it: it stays until its tap is through. The touch alone counts as ridden (coach.js). */
  let held = false;
  let release = 0;

  function make() {
    const onClick = () => {
      held = false;
      if (at) desk.ride?.(at);
    };
    node = el('button', { class: 'btn ride-here', 'data-key': 'along', onClick }, [picture('along')]);
    node.addEventListener('pointerdown', () => {
      window.clearTimeout(release);
      held = true;
    });
    // The click follows the lifted finger, a turn later in some browsers; a finger that slid off gives none.
    for (const name of ['pointerup', 'pointercancel', 'pointerleave']) {
      node.addEventListener(name, () => {
        window.clearTimeout(release);
        release = window.setTimeout(() => { held = false; }, 300);
      });
    }
    node.hidden = true;
    desk.ui.root.append(node);
  }

  /** What it stands over now, or null. */
  function choose() {
    if (quiet()) return null;
    const train = desk.building.train ?? null;
    if (train === null && ridden()) return null;
    const list = aboard(desk).filter((one) => train === null || (one.kind === 'train' && one.id === train));
    return nearest(list, desk.camera.value);
  }

  return {
    /** On every frame. */
    draw() {
      if (held || !desk.ui.root?.append) return;
      if (!node) make();
      at = choose();
      if (!at) {
        if (shown) node.hidden = true;
        shown = '';
        return;
      }
      const spot = desk.painter.toScreen(at.x, at.y, HIGH);
      const [x, y] = freeOf(desk.ui.root).spot(spot, { left: HALF, right: HALF, up: HALF, down: HALF }).map(Math.round);
      const key = `${x} ${y}`;
      if (key === shown) return;
      shown = key;
      node.hidden = false;
      node.setAttribute('aria-label', t('play.along'));
      node.style.transform = `translate(${x - HALF}px, ${y - HALF}px)`;
    },
  };
}
