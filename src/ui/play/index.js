/**
 * @file The play screen: everything round the park. At the top home, the sun on its arc, run and faster; at the side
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
import { createAboutCard } from './about.js';
import { createArc } from './arc.js';
import { createBalloons } from './balloons.js';
import { createHearts } from './hearts.js';
import { createDock } from './dock.js';
import { createEveningCard } from './evening.js';
import { freeOf } from './free.js';
import { createGuestCard } from './guest.js';
import messages from './texts.js';
import { createPack } from './pack.js';
import { picture } from './pictures/index.js';
import { createSay } from './say.js';
import { createStepBack } from './stepback.js';

registerMessages('play', messages);

/** @typedef {import('../../contracts.js').PlayUi} PlayUi */

/**
 * @param {HTMLElement} parent
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {PlayUi}
 */
export function createPlayUi(parent, callbacks) {
  const root = el('main', { class: 'play' });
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
  // A button like run, so that it hides and steps back with it; where it stands is layout.css.
  let times = 1;
  const fast = plain('fast', 'faster', 'play-run play-fast', picture('fast'), () => callbacks.onSpeed?.());
  fast.setAttribute('aria-pressed', 'false');
  const arc = createArc(callbacks);
  const pack = createPack(callbacks, () => settle());
  // Words that went by themselves come back on the first tap; the next one asks for help.
  const help = plain('help', 'help', 'play-pip', pipEmblem(), () => {
    if (!say.kept) return callbacks.onHelp();
    say.bring();
    settle();
  });
  const undo = plain('undo', 'undo', 'play-undo', icon('undo', 'play'), () => callbacks.onStep('undo'));
  // Forward again, after an undo. It has a place of its own, so Undo never moves under a finger that taps on.
  const redo = plain('redo', 'redo', 'play-redo', icon('redo', 'play'), () => callbacks.onStep('redo'));
  /** How long Undo stays after a step, in milliseconds. */
  const UNDO_STAYS = 20000;

  /** Where no button is (free.js): told after anything that moves one. */
  const free = freeOf(root);
  const stepBack = createStepBack(root);
  const balloons = createBalloons(callbacks, () => free);
  const hearts = createHearts();
  /** Whether the screen was measured once, on the page. */
  let settled = false;
  const dock = createDock(callbacks, () => settle());
  const say = createSay(callbacks, root, () => settle());
  const evening = createEveningCard(callbacks);
  const guest = createGuestCard(callbacks);
  const about = createAboutCard(callbacks, () => settle());

  // The hearts first: every button lies over them.
  root.append(
    hearts.node, home, arc.node, run, fast, ...balloons.nodes, ...pack.nodes, evening.node, guest.node, about.node,
    ...say.nodes, help, ...dock.nodes, undo, redo,
  );
  parent.append(root);

  // Undo is there while there is something to take back: just after a step, with something in the hand, lit, and as
  // long as there is something to put forward again.
  let fresh = false;
  let lit = false;
  let cooling = null;
  /** Without them it rests: unseen and deaf to a finger, and still a stop of the Tab key. */
  function rest() {
    undo.classList.toggle('play-undo--rest', !(fresh || lit || dock.holds || !redo.hidden));
    // One of the two is to be seen: Pip's words keep clear of them (layout.css).
    root.classList.toggle('play--turns', !redo.hidden || (!undo.hidden && !undo.classList.contains('play-undo--rest')));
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
    root.classList.toggle('play--pack', pack.open);
    rest();
    root.classList.toggle('play--card', !evening.node.hidden || guest.shown || about.shown);
    root.classList.toggle('play--about', about.open);
    root.classList.toggle('play--evening', !evening.node.hidden);
    help.classList.toggle('play-pip--words', say.kept);
    help.setAttribute('aria-label', t(say.kept ? 'play.said' : 'play.help'));
    settled = Boolean(root.clientWidth);
    say.point();
    free.changed();
  }

  function words() {
    for (const [node, label] of named) {
      let text = t(label === 'run' && running ? 'play.stop' : `play.${label}`);
      if (label === 'faster' && times > 1) text = t('play.faster-times', { n: times });
      node.setAttribute('aria-label', text);
      node.setAttribute('title', text);
    }
    for (const part of [arc, balloons, pack, dock, say, evening, guest, about]) part.label();
    free.changed();
  }

  // Escape closes the backpack or the tray, and leaves the focus on its button.
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !(dock.open || pack.open)) return;
    event.stopPropagation();
    if (pack.open) pack.shut();
    else dock.shut();
  });

  const resized = () => {
    arc.layout();
    settle();
    dock.label();
  };
  window.addEventListener?.('resize', resized);
  const unheard = onLocale(words);

  /** @param {string[]} shown */
  function buttons(shown) {
    help.hidden = !shown.includes('help');
    undo.hidden = !(shown.includes('undo') || shown.includes('redo'));
    /** @type {HTMLButtonElement} */ (undo).disabled = !shown.includes('undo');
    redo.hidden = !shown.includes('redo');
    pack.buttons(shown);
    guest.along(shown.includes('along'));
    dock.buttons(shown);
    settle();
  }

  words();
  buttons(['help']);

  // The sound was put on or off, or the device found its voices: the buttons that read aloud are drawn anew.
  let heard = '';
  const soundNow = () => (callbacks.speaker ? [callbacks.speaker.muted(), callbacks.speaker.readingSilenced(), callbacks.speaker.canReadAloud()].join() : '');
  heard = soundNow();
  callbacks.speaker?.onChange?.(() => {
    const now = soundNow();
    if (now === heard) return;
    heard = now;
    for (const part of [say, evening, guest, about]) part.label();
    settle();
  });

  /** @type {PlayUi} */
  return {
    root,
    side(view, quarters) {
      pack.turned(view, quarters);
    },
    sun(tick, night, shower) {
      // The screen may only now be on the page, with sizes to measure.
      // Once it is set, the page is not asked for its size again: that would make it lay itself out in every frame.
      if (!settled && root.clientWidth) settle();
      root.classList.toggle('play--night', night);
      arc.update(tick, night, shower);
    },
    balloons(list) {
      balloons.show(list);
    },
    hearts(list) {
      hearts.show(list);
    },
    nudge() {
      run.classList.remove('play-run--nudge');
      // Asked for its width, the page begins the hop again.
      run.getBoundingClientRect();
      run.classList.add('play-run--nudge');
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
      if (line) evening.ask(line);
      say.show(line, options);
      settle();
    },
    buttons,
    undoLit(on) {
      undo.classList.toggle('play-undo--lit', on);
      lit = on;
      rest();
      free.changed();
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
    speed(now) {
      times = now;
      // Three arrows for the fastest, so that the three speeds are told apart without colour.
      fast.replaceChildren(picture(now > 3 ? 'faster' : 'fast'));
      fast.setAttribute('aria-pressed', String(now > 1));
      words();
    },
    turnedBack() {
      arc.turnedBack();
    },
    evening(card) {
      evening.show(card);
      settle();
    },
    guest(card) {
      guest.show(card);
      settle();
    },
    about(card, moved) {
      about.show(card, moved);
      settle();
    },
    dispose() {
      clearTimeout(cooling);
      window.removeEventListener?.('resize', resized);
      pack.dispose();
      stepBack.dispose();
      say.dispose();
      unheard();
      root.remove();
    },
  };
}
