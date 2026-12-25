/**
 * @file The play screen: everything round the park. At the top home, the sun on its arc, and run; at the side
 * the small buttons; at the bottom Build with its tray, Pip, undo and the cards. It shows what it is
 * given and tells what a finger wants; app/game.js decides.
 *
 * `buttons(shown)` knows 'help', 'undo', 'photo', 'album', 'along' and 'round', and for the tabs that come later
 * 'tab-green', 'tab-path', 'tab-track' and 'feast'. Home, settings, the sun, rides and stalls are always there.
 */
import './play.css';
import './shower.css';
import './dock.css';
import './cards.css';
import './layout.css';
import { onLocale, registerMessages, t } from '../../i18n/index.js';
import '../base/register.js';
import { pipEmblem } from '../base/brand.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import '../names/index.js';
import { createArc } from './arc.js';
import { createBalloons } from './balloons.js';
import { createDock } from './dock.js';
import { createEveningCard } from './evening.js';
import { freeOf } from './free.js';
import { createGuestCard } from './guest.js';
import messages from './messages.js';
import { picture } from './pictures/index.js';
import { createSay } from './say.js';

registerMessages('play', messages);

/** @typedef {import('../../contracts.js').PlayUi} PlayUi */

/**
 * @param {HTMLElement} parent
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {PlayUi}
 */
export function createPlayUi(parent, callbacks) {
  const root = el('div', { class: 'play' });
  /** The buttons that carry only a picture, with the key of their label. */
  const named = [];
  const plain = (key, label, className, drawing, onClick) => {
    const node = el('button', { class: `btn ${className}`, 'data-key': key, onClick }, [drawing]);
    named.push([node, label]);
    return node;
  };

  let running = false;
  const home = plain('home', 'home', 'play-home', icon('home', 'play'), () => callbacks.onHome());
  const run = plain('run', 'run', 'play-run', icon('play', 'play'), () => callbacks.onRun(!running));
  const arc = createArc(callbacks);
  const settings = plain('park-settings', 'settings', 'play-small', icon('settings', 'play'), () => callbacks.onSettings());
  const album = plain('album', 'album', 'play-small', picture('album'), () => callbacks.onAlbum());
  const photo = plain('photo', 'photo', 'play-small', picture('photo'), () => callbacks.onPhoto());
  const along = plain('along', 'along', 'play-small', picture('along'), () => callbacks.onAlong());
  const round = plain('round', 'round', 'play-small', picture('round'), () => callbacks.onSide?.());
  const needle = /** @type {SVGElement} */ (round.querySelector('[data-needle]'));
  const side = el('div', { class: 'play-side' }, [settings, album, photo, along, round]);
  const help = plain('help', 'help', 'play-pip', pipEmblem(), () => callbacks.onHelp());
  const undo = plain('undo', 'undo', 'play-undo', icon('undo', 'play'), () => callbacks.onUndo());
  /** How long Undo stays after a step, in milliseconds. */
  const UNDO_STAYS = 20000;

  /** Where no button is (free.js): told after anything that moves one. */
  const free = freeOf(root);
  const balloons = createBalloons(callbacks, () => free);
  /** Whether the screen was measured once, on the page. */
  let settled = false;
  const dock = createDock(callbacks, () => settle());
  const say = createSay(callbacks, root);
  const evening = createEveningCard(callbacks);
  const guest = createGuestCard(callbacks);

  root.append(
    home, arc.node, run, ...balloons.nodes, side, evening.node, guest.node, ...say.nodes, help, ...dock.nodes, undo,
  );
  parent.append(root);

  // Undo is there while there is something to take back: just after a step, with something in the hand, and lit.
  let fresh = false;
  let lit = false;
  let cooling = null;
  /** Without them it rests: unseen and deaf to a finger, and still a stop of the Tab key. */
  function rest() {
    undo.classList.toggle('play-undo--rest', !(fresh || lit || dock.holds));
  }
  function cool() {
    fresh = false;
    rest();
    free.changed();
  }

  /** After anything that moves a button. */
  function settle() {
    root.classList.toggle('play--strip', dock.open);
    root.classList.toggle('play--kinds', dock.view === 'kinds');
    rest();
    root.classList.toggle('play--card', !evening.node.hidden || guest.shown);
    settled = Boolean(root.clientWidth);
    say.point();
    free.changed();
  }

  function words() {
    for (const [node, label] of named) {
      const text = t(label === 'run' && running ? 'play.stop' : `play.${label}`);
      node.setAttribute('aria-label', text);
      node.setAttribute('title', text);
    }
    for (const part of [arc, balloons, dock, say, evening, guest]) part.label();
    free.changed();
  }

  // Escape closes the tray, and leaves the focus on Build.
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !dock.open) return;
    event.stopPropagation();
    dock.shut();
  });

  const resized = () => {
    arc.layout();
    settle();
  };
  window.addEventListener?.('resize', resized);
  const unheard = onLocale(words);

  /** @param {string[]} shown */
  function buttons(shown) {
    for (const [node, key] of /** @type {const} */ ([[help, 'help'], [undo, 'undo'], [photo, 'photo'], [album, 'album'], [along, 'along'], [round, 'round']])) {
      node.hidden = !shown.includes(key);
    }
    guest.along(shown.includes('along'));
    dock.buttons(shown);
    settle();
  }

  words();
  buttons(['help']);

  /** @type {PlayUi} */
  return {
    root,
    side(side, quarters) {
      round.classList.toggle('play-round--turned', side !== 0);
      needle.setAttribute('transform', `translate(24 27) scale(1 .56) rotate(${(45 + quarters * 90).toFixed(1)})`);
    },
    sun(tick, marks, night, shower) {
      // The screen may only now be on the page, with sizes to measure.
      // Once it is set, the page is not asked for its size again: that would make it lay itself out in every frame.
      if (!settled && root.clientWidth) settle();
      root.classList.toggle('play--night', night);
      arc.update(tick, marks, night, shower);
    },
    balloons(list) {
      balloons.show(list);
    },
    strip(tab, items, chosen, folded) {
      dock.strip(tab, items, chosen, folded);
      settle();
    },
    bench(seats, all) {
      dock.bench(seats, all);
      settle();
    },
    say(line, options) {
      say.show(line, options);
      free.changed();
    },
    buttons,
    undoLit(on) {
      undo.classList.toggle('play-undo--lit', on);
      lit = on;
      rest();
    },
    stepped() {
      fresh = true;
      clearTimeout(cooling);
      cooling = setTimeout(cool, UNDO_STAYS);
      /** @type {any} */ (cooling)?.unref?.();
      settle();
    },
    cart(count) {
      dock.cart(count);
      settle();
    },
    running(on) {
      if (running === on) return;
      running = on;
      run.replaceChildren(on ? picture('pause', 'play-pause') : icon('play', 'play'));
      run.setAttribute('aria-pressed', String(on));
      words();
    },
    evening(card) {
      evening.show(card);
      settle();
    },
    guest(card) {
      guest.show(card);
      settle();
    },
    dispose() {
      clearTimeout(cooling);
      window.removeEventListener?.('resize', resized);
      unheard();
      root.remove();
    },
  };
}
