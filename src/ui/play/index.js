/**
 * @file The play screen: everything round the park. At the top home, the sun on its arc, and run; at the side
 * the small buttons; at the bottom the tabs with their strip, Pip, undo and the cards. It shows what it is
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
import { createDock, keyOf } from './dock.js';
import { createEveningCard } from './evening.js';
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

  /** What a balloon keeps clear of: the buttons at the side. Measured when they change, not on every frame. */
  let column = null;
  const balloons = createBalloons(callbacks, () => column);
  const dock = createDock(callbacks);
  const say = createSay(callbacks, root);
  const evening = createEveningCard(callbacks);
  const guest = createGuestCard(callbacks);

  root.append(
    home, arc.node, run, ...balloons.nodes, side, evening.node, guest.node, ...say.nodes, help, ...dock.nodes, undo,
  );
  parent.append(root);

  /** After anything that moves a button. */
  function settle() {
    root.classList.toggle('play--strip', dock.showing);
    root.classList.toggle('play--card', !evening.node.hidden || guest.shown);
    const box = side.getBoundingClientRect?.();
    column = box?.width ? {
      left: box.left < window.innerWidth / 2 ? box.right : 0,
      right: box.left < window.innerWidth / 2 ? 0 : box.left,
      bottom: box.bottom,
    } : null;
    say.point();
  }

  function words() {
    for (const [node, label] of named) {
      const text = t(label === 'run' && running ? 'play.stop' : `play.${label}`);
      node.setAttribute('aria-label', text);
      node.setAttribute('title', text);
    }
    for (const part of [arc, balloons, dock, say, evening, guest]) part.label();
  }

  // Escape closes the strip, and leaves the focus on its tab.
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !dock.open) return;
    event.stopPropagation();
    const key = keyOf(dock.open);
    const tab = /** @type {HTMLElement|null} */ (root.querySelector(`[data-key="${key}"]`));
    callbacks.onTab(null);
    tab?.focus?.();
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
      if (!column && root.clientWidth) settle();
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
    bench(free, all) {
      dock.bench(free, all);
      say.point();
    },
    say(line, options) {
      say.show(line, options);
    },
    buttons,
    undoLit(on) {
      undo.classList.toggle('play-undo--lit', on);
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
      window.removeEventListener?.('resize', resized);
      unheard();
      root.remove();
    },
  };
}
