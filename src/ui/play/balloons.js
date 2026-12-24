/**
 * @file The balloons over the park: a picture of what is missed, how many miss it, and a hand that points off
 * the screen when the place is out of view. `app/` says where they are, on every frame.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { picture } from './pictures/index.js';

/** Half a balloon's width. */
const HALF = 30;
/** At an edge the hand sticks out this far from the middle of the balloon: it stays on the screen. */
const HAND = 66;

/** Which way the hand points, in degrees: 0 is up, clockwise. From the middle of the screen to the balloon. */
export function handAngle([x, y], width, height) {
  return Math.round((Math.atan2(x - width / 2, height / 2 - y) * 180) / Math.PI);
}

/**
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {() => ({ left: number, right: number, bottom: number }|null)} column the buttons at the side, which a balloon keeps clear of
 */
export function createBalloons(callbacks, column) {
  const node = el('div', { class: 'play-balloons' });
  const news = el('p', { class: 'play-unseen', role: 'status' });
  /** @type {ReturnType<typeof slot>[]} */
  const slots = [];
  let seen = new Set();

  function slot(n) {
    const count = el('b', { class: 'play-balloon-count' });
    const hand = el('span', { class: 'play-balloon-hand', 'aria-hidden': 'true' }, [icon('hand', 'play')]);
    const shape = el('span', { class: 'play-balloon-shape' });
    const button = /** @type {HTMLButtonElement} */ (el('button', { class: 'play-balloon', 'data-key': `balloon-${n}`, hidden: '' }, [
      hand, shape, count,
    ]));
    const made = { button, count, shape, balloon: null, need: '', key: '' };
    button.addEventListener('click', () => callbacks.onBalloon(made.balloon));
    node.append(button);
    return made;
  }

  function words(made) {
    made.button.setAttribute('aria-label', t('play.balloon', { need: t(`play.need.${made.balloon.need}`), count: made.balloon.count }));
  }

  /** On the screen with its hand, away from the buttons at the side and from a balloon that is there already. */
  function settle(x, y, edge, taken) {
    if (edge) x = Math.max(HAND, Math.min(window.innerWidth - HAND, x));
    const side = column();
    // At an edge the hand sticks out too: it keeps clear of the buttons with the balloon.
    const reach = edge ? HAND : HALF;
    if (side && y - 2 * HALF < side.bottom) {
      if (side.right > 0 && x + reach > side.right) x = side.right - reach;
      if (side.left > 0 && x - reach < side.left) x = side.left + reach;
    }
    while (taken.some(([tx, ty]) => Math.abs(tx - x) < 2 * HALF && Math.abs(ty - y) < 2 * HALF)) y += 2 * HALF;
    return [Math.round(x), Math.round(y)];
  }

  return {
    nodes: [node, news],
    label() {
      for (const made of slots) if (made.balloon) words(made);
    },
    /** @param {{ balloon: import('../../contracts.js').Balloon, at: [number, number], edge: boolean }[]} list */
    show(list) {
      while (slots.length < list.length) slots.push(slot(slots.length));
      const taken = [];
      slots.forEach((made, n) => {
        const entry = list[n];
        const { button } = made;
        if (!entry) {
          if (!button.hidden) {
            button.hidden = true;
            made.key = '';
          }
          return;
        }
        const { balloon, edge } = entry;
        const [x, y] = settle(entry.at[0], entry.at[1], edge, taken);
        taken.push([x, y]);
        const key = `${balloon.need} ${balloon.count} ${x} ${y} ${edge}`;
        made.balloon = balloon;
        if (key === made.key) return;
        made.key = key;
        button.hidden = false;
        if (made.need !== balloon.need) {
          made.need = balloon.need;
          made.shape.replaceChildren(picture(`need-${balloon.need}`));
        }
        made.count.textContent = String(balloon.count);
        words(made);
        button.classList.toggle('play-balloon--edge', edge);
        button.style.transform = `translate(${x}px, ${y}px) translate(-50%, ${edge ? '-50%' : '-100%'})`;
        if (edge) button.style.setProperty('--angle', `${handAngle([x, y], window.innerWidth, window.innerHeight)}deg`);
      });
      const now = new Set(list.map(({ balloon }) => balloon.need));
      const fresh = list.find(({ balloon }) => !seen.has(balloon.need));
      seen = now;
      if (fresh) news.textContent = t('play.newBalloon', { need: t(`play.need.${fresh.balloon.need}`), count: fresh.balloon.count });
    },
  };
}
