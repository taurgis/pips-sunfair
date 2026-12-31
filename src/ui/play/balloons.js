/**
 * @file The balloons over the park: a picture of what is missed, and a hand that points off the screen when the place is
 * out of view. One that is helped turns pink with a heart. `app/` says where they are, on every frame.
 */
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { clearSpot } from './free.js';
import { picture } from './pictures/index.js';

/** Half a balloon's width. */
const HALF = 30;
/** At an edge the hand sticks out this far from the middle of the balloon: it stays on the screen. */
const HAND = 66;
/** Where the drawing of the hand lies along its way out, from and to, and half its width; a tablet's is the larger. */
const DRAWN = { from: 16, to: 62, half: 18 };
/** A balloon that had to keep its hand off the top stays this much further from there. */
const OFF_TOP = 34;
/** What a balloon covers round the point of its place, with its heart; past the edge it stands round that point. */
const REACH = { left: HALF, right: HALF + 5, up: 74, down: 0 };
const EDGE_REACH = { left: HALF, right: HALF + 5, up: HALF + 6, down: HALF };
/** The ways a balloon can look, as classes: helped, "I am here", and what helps is in the hand. */
const LOOKS = /** @type {const} */ (['glad', 'here', 'wanted']);
/** Moved further than this from its place, a balloon points to it with its hand. */
const MOVED = 2;

/** Which way the hand points, in degrees: 0 is up, clockwise. From the middle of the screen to the balloon. */
export function handAngle([x, y], width, height) {
  return Math.round((Math.atan2(x - width / 2, height / 2 - y) * 180) / Math.PI);
}

/**
 * The box round the hand of a balloon at the edge, which points from the middle of the screen out past it.
 * @param {[number, number]} at the middle of the balloon @returns {import('./free.js').Box}
 */
export function handBox([x, y], width, height) {
  const turn = (handAngle([x, y], width, height) * Math.PI) / 180;
  const [dx, dy] = [Math.sin(turn), -Math.cos(turn)];
  const ends = [DRAWN.from, DRAWN.to].flatMap((far) => [-DRAWN.half, DRAWN.half].map((side) => [x + dx * far - dy * side, y + dy * far + dx * side]));
  const [xs, ys] = [ends.map((end) => end[0]), ends.map((end) => end[1])];
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

const meet = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/**
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {() => { taken(): import('./free.js').Box[], over?(): import('./free.js').Box[], top?(): import('./free.js').Box[],
 *   bounds(): import('./free.js').Box }} free where the buttons are (free.js)
 */
export function createBalloons(callbacks, free) {
  const node = el('div', { class: 'play-balloons' });
  const news = el('p', { class: 'play-unseen', role: 'status' });
  /** @type {ReturnType<typeof slot>[]} */
  const slots = [];
  let seen = new Set();

  function slot(n) {
    const heart = el('span', { class: 'play-balloon-heart' }, [picture('heart')]);
    const hand = el('span', { class: 'play-balloon-hand', 'aria-hidden': 'true' }, [icon('hand', 'play')]);
    const shape = el('span', { class: 'play-balloon-shape' });
    const button = /** @type {HTMLButtonElement} */ (el('button', { class: 'play-balloon', 'data-key': `balloon-${n}`, hidden: '' }, [
      hand, shape, heart,
    ]));
    const made = { button, shape, balloon: null, look: '', need: '', key: '' };
    button.addEventListener('click', () => callbacks.onBalloon(made.balloon));
    node.append(button);
    return made;
  }

  function words(made) {
    made.button.setAttribute('aria-label', t(made.look === 'glad' ? 'play.helped' : 'play.balloon', { need: t(`play.need.${made.balloon.need}`) }));
  }

  /**
   * Over its place; where that is under a button, under another balloon or off the screen, close by with its hand.
   * @param {[number, number]} want @param {import('./free.js').Box[]} taken
   * One that is helped is on its way or over what helps it: it only keeps clear of the buttons, and no hand points at it.
   * @returns {{ at: [number, number], edge: boolean }}
   */
  function settle(want, edge, taken, glad) {
    const around = free();
    const bounds = around.bounds();
    const buttons = around.over?.() ?? around.taken();
    if (glad && !edge) return { at: clearSpot(want, REACH, bounds, buttons), edge };
    if (!edge) {
      const at = clearSpot(want, REACH, bounds, [...buttons, ...taken]);
      if (Math.hypot(at[0] - want[0], at[1] - want[1]) <= MOVED) return { at, edge };
    }
    // The hand stays on the screen too.
    const inner = {
      left: Math.max(bounds.left, HAND - HALF), right: Math.min(bounds.right, window.innerWidth - HAND + EDGE_REACH.right),
      top: Math.max(bounds.top, HAND - EDGE_REACH.up), bottom: Math.min(bounds.bottom, window.innerHeight - HAND + HALF),
    };
    // The hand keeps off the bar of the sun, run and faster: a child would take it for Pip's.
    const guarded = around.top?.() ?? [];
    let away = [];
    let at = clearSpot(want, EDGE_REACH, inner, [...buttons, ...taken]);
    for (let more = OFF_TOP; more <= 3 * OFF_TOP; more += OFF_TOP) {
      const box = handBox(at, window.innerWidth, window.innerHeight);
      if (!guarded.some((one) => meet(box, one))) break;
      away = guarded.map((one) => ({ left: one.left - more, right: one.right + more, top: one.top - more, bottom: one.bottom + more }));
      at = clearSpot(want, EDGE_REACH, inner, [...buttons, ...taken, ...away]);
    }
    return { at, edge: true };
  }

  return {
    nodes: [node, news],
    label() {
      for (const made of slots) if (made.balloon) words(made);
    },
    /** @param {{ balloon: import('../../contracts.js').Balloon, at: [number, number], edge: boolean, look?: 'glad'|'here'|'wanted' }[]} list */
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
        const { balloon, look = '' } = entry;
        const { at, edge } = settle(entry.at, entry.edge, taken, look === 'glad');
        const [x, y] = at.map(Math.round);
        taken.push({ left: x - HALF, right: x + HALF, top: y - (edge ? HALF : 70), bottom: y + (edge ? HALF : 0) });
        const key = `${balloon.need} ${look} ${x} ${y} ${edge}`;
        made.balloon = balloon;
        if (key === made.key) return;
        made.key = key;
        button.hidden = false;
        if (made.need !== balloon.need) {
          made.need = balloon.need;
          made.shape.replaceChildren(picture(`need-${balloon.need}`));
        }
        made.look = look;
        for (const name of LOOKS) button.classList.toggle(`play-balloon--${name}`, look === name);
        words(made);
        button.classList.toggle('play-balloon--edge', edge);
        button.style.transform = `translate(${x}px, ${y}px) translate(-50%, ${edge ? '-50%' : '-100%'})`;
        if (edge) button.style.setProperty('--angle', `${handAngle([x, y], window.innerWidth, window.innerHeight)}deg`);
      });
      const nameOf = (entry) => `${entry.balloon.need} ${entry.look === 'glad'}`;
      const fresh = list.find((entry) => !seen.has(nameOf(entry)));
      seen = new Set(list.map(nameOf));
      if (fresh) news.textContent = t(fresh.look === 'glad' ? 'play.helped' : 'play.newBalloon', { need: t(`play.need.${fresh.balloon.need}`) });
    },
  };
}
