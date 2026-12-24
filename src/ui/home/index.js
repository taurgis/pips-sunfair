/**
 * @file The start screen. A stand-in until package H1: the name, Play, the three islands and the way to the settings.
 */
import './home.css';
import { registerMessages, t } from '../../i18n/index.js';
import '../base/register.js';
import { pipEmblem, wordmark } from '../base/brand.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import messages from './messages.js';

registerMessages('home', messages);

/**
 * @param {HTMLElement} parent
 * @param {import('../../contracts.js').HomeCallbacks} callbacks
 * @returns {import('../../contracts.js').HomeUi}
 */
export function createHome(parent, callbacks) {
  const root = el('main', { class: 'home', hidden: '' });
  parent.append(root);

  const small = (key, label, drawing, onClick) => el('button', {
    class: 'btn home-small', 'data-key': key, 'aria-label': label, title: label, onClick,
  }, [icon(drawing, 'home')]);

  function draw() {
    const state = callbacks.getState();
    const sound = state.muted ? 'home.soundOff' : 'home.soundOn';
    root.replaceChildren(
      el('div', { class: 'home-corner' }, [
        small('sound', t(sound), state.muted ? 'soundOff' : 'soundOn', () => callbacks.onSound(!state.muted)),
        small('language', t('home.language'), 'globe', () => callbacks.onLanguage()),
        small('settings', t('home.settings'), 'settings', () => callbacks.onSettings()),
      ]),
      pipEmblem(),
      el('h1', {}, [wordmark()]),
      el('button', { class: 'btn btn--primary home-play', 'data-key': 'play', onClick: () => callbacks.onPlay(state.last, false) }, [
        icon('play', 'home'), el('span', { text: t('home.play') }),
      ]),
      el('div', { class: 'home-islands' }, state.islands.map((taken, n) => el('button', {
        class: 'btn', 'data-key': `island-${n + 1}`, onClick: () => callbacks.onPlay(n, false),
      }, [el('span', { text: t('home.island', { n: n + 1 }) }), ...(taken ? [] : [el('small', { text: t('home.empty') })])]))),
      ...(state.islands[state.last] ? [el('button', {
        class: 'btn btn--small', 'data-key': 'free', onClick: () => callbacks.onPlay(state.last, true),
      }, [el('span', { text: t('home.free') })])] : []),
      ...(state.updateReady ? [el('button', { class: 'btn btn--small', 'data-key': 'update', onClick: () => callbacks.onUpdate() }, [
        el('span', { text: t('home.update') }),
      ])] : []),
    );
  }

  return {
    open() {
      root.hidden = false;
      draw();
    },
    close() {
      root.hidden = true;
    },
    refresh() {
      if (!root.hidden) draw();
    },
  };
}
