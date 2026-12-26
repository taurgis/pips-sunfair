/**
 * @file The start screen: the top row of the Pip series (language, sound and settings), Pip as the sun over the
 * island, the name, one large yellow Play that shows which island it opens, and the three islands with a face
 * each. Behind it the island: empty at sunrise on the first visit, lit up in the evening later, or the last picture
 * of the park when `app/` gives one.
 */
import './home.css';
import { getLocale, registerMessages, t } from '../../i18n/index.js';
import { LOCALES } from '../../i18n/locale-list.js';
import '../base/register.js';
import { pipEmblem, wordmark } from '../base/brand.js';
import { isDialogOpen } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { createBackdrop } from './backdrop.js';
import { freePicture, islandPicture } from './faces.js';
import messages from './messages.js';

registerMessages('home', messages);

const ISLANDS = 3;

/**
 * @param {HTMLElement} parent
 * @param {import('../../contracts.js').HomeCallbacks} callbacks
 * @returns {import('../../contracts.js').HomeUi}
 */
export function createHome(parent, callbacks) {
  const backdrop = createBackdrop();
  const content = el('div', { class: 'home-content' });
  const root = el('main', { class: 'home' }, [backdrop.node, content]);
  root.hidden = true;
  parent.append(root);
  /** The sun and the room for the island, as they lie on the page now. */
  let places = null;
  let listening = false;
  /** The frame and then the timer that a painting waits for. Each kind is numbered by itself: a number goes back only
   * to the kind it came from, or it calls off somebody else's frame (the loading of a park, for one). */
  let frame = 0;
  let timer = 0;

  function soundButton() {
    const button = el('button', { class: 'btn home-sound', 'data-key': 'sound' });
    const sync = () => {
      const { muted, soundChosen } = callbacks.getState();
      button.className = `btn home-sound${soundChosen ? '' : ' is-asking'}`;
      if (!soundChosen) {
        button.replaceChildren(icon('soundOn', 'home'), el('span', { text: t('home.askSound') }));
        return;
      }
      // A switch keeps its name; the drawing and `aria-pressed` show how it stands.
      button.setAttribute('aria-pressed', String(!muted));
      button.setAttribute('aria-label', t('home.soundOn'));
      button.replaceChildren(icon(muted ? 'soundOff' : 'soundOn', 'home'));
    };
    button.addEventListener('click', () => {
      const { muted, soundChosen } = callbacks.getState();
      // A tap on the question is a yes. The click is heard as a hello.
      const silent = soundChosen ? !muted : false;
      callbacks.onSound(silent);
      if (!silent) callbacks.onSfx('button');
      sync();
    });
    sync();
    return button;
  }

  function topRow() {
    // The language in its own name, so that it is found by someone who reads no other.
    const language = LOCALES.find((locale) => locale.id === getLocale())?.name ?? '';
    return el('div', { class: 'home-top' }, [
      el('button', {
        class: 'btn home-lang', 'data-key': 'language', 'aria-label': `${t('home.language')}: ${language}`,
        onClick: () => callbacks.onLanguage(),
      }, [icon('globe', 'home'), el('span', { class: 'home-lang-name', text: language })]),
      el('div', { class: 'home-tools' }, [
        soundButton(),
        el('button', {
          class: 'btn home-settings', 'data-key': 'settings', 'aria-label': t('home.settings'), onClick: () => callbacks.onSettings(),
        }, [icon('settings', 'home')]),
      ]),
    ]);
  }

  /** @param {number} n @param {boolean} taken @param {boolean} last it is the one that Play opens */
  function islandButton(n, taken, last) {
    return el('button', {
      class: `btn home-island${last ? ' is-last' : ''}`, 'data-key': `island-${n + 1}`,
      'aria-label': t(taken ? 'home.island' : 'home.islandNew', { n: n + 1 }),
      ...(last ? { 'aria-current': 'true' } : {}),
      onClick: () => callbacks.onPlay(n, false),
    }, [
      islandPicture(n, taken),
      el('span', { class: 'home-island-name', text: t('home.island', { n: n + 1 }) }),
      // With a space between, so that the words one sees are found in the name.
      ...(taken ? [] : [el('small', { class: 'home-new', text: ` ${t('home.empty')}` })]),
    ]);
  }

  function draw() {
    const { islands, free: freeIslands, last, updateReady } = callbacks.getState();
    const play = el('button', { class: 'btn btn--primary home-play', 'data-key': 'play', onClick: () => callbacks.onPlay(last, false) }, [
      icon('play', 'home'),
      el('span', { class: 'home-play-text' }, [
        el('span', { text: t('home.play') }),
        el('span', { class: 'home-play-island', text: t('home.island', { n: last + 1 }) }),
      ]),
      islandPicture(last, Boolean(islands[last])),
    ]);
    const sun = el('button', {
      class: 'home-sun', 'data-key': 'pip', 'aria-label': t('home.pip'), onClick: () => callbacks.onSfx('heart'),
    }, [pipEmblem()]);
    const room = el('div', { class: 'home-room' });
    // The free island of the island that Play opens, beside it: there after the first evening.
    const offered = freeIslands?.[last];
    const free = offered ? el('button', {
      class: 'btn home-free', 'data-key': 'free', onClick: () => callbacks.onPlay(last, true),
      ...(offered === 'new' ? { 'aria-label': t('home.freeNew') } : {}),
    }, [
      freePicture(), el('span', { text: t('home.free') }),
      ...(offered === 'new' ? [el('small', { class: 'home-new', 'aria-hidden': 'true', text: t('home.empty') })] : []),
    ]) : null;
    const actions = [
      el('div', { class: 'home-row' }, [play, ...(free ? [free] : [])]),
      el('div', { class: 'home-islands' }, Array.from({ length: ISLANDS }, (_, n) => islandButton(n, Boolean(islands[n]), n === last))),
      ...(updateReady ? [el('button', { class: 'btn btn--small home-update', 'data-key': 'update', onClick: () => callbacks.onUpdate() }, [
        icon('restart', 'home'), el('span', { text: t('home.update') }),
      ])] : []),
    ];
    content.replaceChildren(
      topRow(), sun,
      el('h1', { class: 'home-title', dir: 'ltr' }, [wordmark()]),
      room,
      el('div', { class: 'home-actions' }, actions),
    );
    places = { sun, room };
    return play;
  }

  function paint() {
    if (root.hidden || !places?.room.getBoundingClientRect) return;
    const { islands, last } = callbacks.getState();
    backdrop.paint({
      mood: islands[last] ? 'evening' : 'sunrise',
      width: root.clientWidth, height: root.clientHeight, ratio: window.devicePixelRatio || 1,
      room: places.room.getBoundingClientRect(), sun: places.sun.getBoundingClientRect(),
    });
  }

  function listen(on) {
    if (on === listening || !window.addEventListener) return;
    listening = on;
    window[on ? 'addEventListener' : 'removeEventListener']('resize', paint);
  }

  function stopWaiting() {
    if (frame) window.cancelAnimationFrame?.(frame);
    if (timer) window.clearTimeout?.(timer);
    frame = 0;
    timer = 0;
  }

  /** Paint once the screen has been shown: the buttons come first, and the page is laid out by then. */
  function paintSoon() {
    if (!window.requestAnimationFrame) return;
    stopWaiting();
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      timer = window.setTimeout(() => {
        timer = 0;
        paint();
      }, 0);
    });
  }

  function live(on) {
    backdrop.live(on);
    root.className = `home${on ? ' is-live' : ''}`;
  }

  function lastPicture() {
    const { islands, last } = callbacks.getState();
    backdrop.picture((islands[last] && callbacks.picture?.(last)) || null);
  }

  return {
    open() {
      root.hidden = false;
      const play = draw();
      paintSoon();
      lastPicture();
      listen(true);
      // The heading face may come in after the first paint and move things.
      document.fonts?.ready.then(paintSoon);
      // Behind a dialog the focus stays where it is.
      if (!isDialogOpen()) play.focus({ preventScroll: true });
    },
    close() {
      root.hidden = true;
      stopWaiting();
      listen(false);
      backdrop.stop();
      // The next park is loaded: nothing of it is seen through.
      live(false);
    },
    refresh() {
      if (root.hidden) return;
      draw();
      paintSoon();
    },
    live,
  };
}
