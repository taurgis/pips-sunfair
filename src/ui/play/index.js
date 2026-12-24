/**
 * @file The play screen. A stand-in until package U1: plain buttons, a slider for the sun, and no drawings.
 * It shows what it is given and tells what a finger wants; app/game.js decides.
 */
import './play.css';
import { getLocale, registerMessages, t } from '../../i18n/index.js';
import '../base/register.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import '../names/index.js';
import messages from './messages.js';

registerMessages('play', messages);

/** @typedef {import('../../contracts.js').PlayUi} PlayUi */
/** @typedef {import('../../contracts.js').Tab} Tab */

const DAY = 1200;
/** @type {Tab[]} */
const TABS = ['rides', 'stalls'];
/** The buttons of the top row and the one drawing each has until U1 draws its own. */
const CORNER = { home: 'home', 'park-settings': 'settings', album: 'save', photo: 'spark', along: 'next', follow: 'close' };
/** The hour as a child of the arc reads it, 8 to 20. */
const hour = (tick) => Math.floor(tick / 100) + 8;

const button = (key, label, onClick, children) => el('button', {
  class: 'btn btn--small play-btn', 'data-key': key, 'aria-label': label, title: label, onClick,
}, children);

/**
 * @param {HTMLElement} parent
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {PlayUi}
 */
export function createPlayUi(parent, callbacks) {
  const root = el('div', { class: 'play' });
  const corner = el('div', { class: 'play-corner' });
  const balloons = el('div', { class: 'play-balloons' });
  const say = el('p', { class: 'card play-say', role: 'status', hidden: '' });
  const bench = el('p', { class: 'play-bench', hidden: '' });
  const items = el('div', { class: 'play-items', hidden: '' });
  const tabs = el('div', { class: 'play-tabs' });
  const slider = /** @type {HTMLInputElement} */ (el('input', {
    class: 'play-slider', type: 'range', min: '0', max: String(DAY), step: '1', value: '0', 'data-key': 'sun', dir: 'ltr',
  }));
  const marks = el('div', { class: 'play-marks', 'aria-hidden': 'true' });
  const clock = el('span', { class: 'play-hour' });
  const bottom = el('div', { class: 'play-bottom' });
  const evening = el('section', { class: 'card play-evening', hidden: '' });
  const guest = el('section', { class: 'card play-guest', hidden: '' });
  let running = false;
  let dragging = false;
  let shown = [];
  let language = '';

  const grab = () => {
    if (dragging) return;
    dragging = true;
    callbacks.onSun(Number(slider.value), 'start');
  };
  slider.addEventListener('pointerdown', grab);
  slider.addEventListener('input', () => {
    grab();
    callbacks.onSun(Number(slider.value), 'move');
  });
  const letGo = () => {
    if (!dragging) return;
    dragging = false;
    callbacks.onSun(Number(slider.value), 'end');
  };
  for (const type of ['change', 'pointerup', 'pointercancel']) slider.addEventListener(type, letGo);

  /** The words that stay on the screen, drawn again in a new language. */
  function words() {
    if (language === getLocale()) return;
    language = getLocale();
    slider.setAttribute('aria-label', t('play.sun'));
    const run = button('run', t(running ? 'play.stop' : 'play.run'), () => callbacks.onRun(!running), [icon(running ? 'moon' : 'play', 'play')]);
    bottom.replaceChildren(
      run,
      el('div', { class: 'play-arc' }, [marks, slider]),
      clock,
      button('undo', t('play.undo'), () => callbacks.onUndo(), [icon('undo', 'play')]),
      button('help', t('play.help'), () => callbacks.onHelp(), [icon('info', 'play')]),
    );
    const actions = {
      home: () => callbacks.onHome(), 'park-settings': () => callbacks.onSettings(), album: () => callbacks.onAlbum(),
      photo: () => callbacks.onPhoto(), along: () => callbacks.onAlong(), follow: () => callbacks.onFollow(null),
    };
    const labels = { home: 'home', 'park-settings': 'settings', album: 'album', photo: 'photo', along: 'along', follow: 'followStop' };
    corner.replaceChildren(...Object.entries(CORNER).map(([key, drawing]) => button(
      key, t(`play.${labels[key]}`), actions[key], [icon(/** @type {any} */ (drawing), 'play')],
    )));
    show(shown);
  }

  /** @param {string[]} list */
  function show(list) {
    shown = list;
    for (const node of root.querySelectorAll('[data-key]')) {
      const key = node.getAttribute('data-key');
      if (['undo', 'help', 'album', 'photo', 'along', 'follow'].includes(key)) node.toggleAttribute('hidden', !list.includes(key));
    }
  }

  root.append(corner, balloons, say, evening, guest, el('div', { class: 'play-foot' }, [bench, items, tabs, bottom]));
  parent.append(root);
  words();

  /** @type {PlayUi} */
  const ui = {
    root,
    sun(tick, list, night) {
      words();
      if (!dragging) slider.value = String(tick);
      clock.textContent = t('play.hour', { hour: hour(tick) });
      slider.setAttribute('aria-valuetext', clock.textContent);
      root.classList.toggle('play--night', night);
      marks.replaceChildren(...list.map((mark) => {
        const node = el('i', { class: `play-mark play-mark--${mark.need}` });
        node.style.left = `${(mark.tick / DAY) * 100}%`;
        return node;
      }));
    },
    balloons(list) {
      while (balloons.children.length < list.length) {
        const n = balloons.children.length;
        balloons.append(el('button', { class: 'btn btn--small play-balloon', 'data-key': `balloon-${n}` }));
      }
      [...balloons.children].forEach((node, n) => {
        const entry = list[n];
        const element = /** @type {HTMLButtonElement} */ (node);
        element.hidden = !entry;
        if (!entry) return;
        const label = t('play.balloon', { need: t(`play.need.${entry.balloon.need}`), count: entry.balloon.count });
        if (element.textContent !== label) element.textContent = label;
        element.onclick = () => callbacks.onBalloon(entry.balloon);
        element.classList.toggle('play-balloon--edge', entry.edge);
        element.style.transform = `translate(${Math.round(entry.at[0])}px, ${Math.round(entry.at[1])}px) translate(-50%, -100%)`;
      });
    },
    strip(tab, list, chosen) {
      words();
      tabs.replaceChildren(...TABS.map((name) => {
        const node = button(`tab-${name}`, t(`play.tab.${name}`), () => callbacks.onTab(tab === name ? null : name), [
          el('span', { text: t(`play.tab.${name}`) }),
        ]);
        node.setAttribute('aria-pressed', String(tab === name));
        return node;
      }));
      items.hidden = !tab;
      items.replaceChildren(...(tab ? list : []).map((item) => {
        const left = item.left === undefined ? [] : [el('small', { text: t('play.left', { count: item.left }) })];
        const node = button(`item-${item.kind}`, item.name, () => callbacks.onItem(item.kind), [el('span', { text: item.name }), ...left]);
        node.setAttribute('aria-pressed', String(chosen === item.kind));
        if (!item.ready) node.setAttribute('disabled', '');
        return node;
      }));
    },
    bench(free, all) {
      bench.hidden = !all;
      bench.textContent = t('play.bench', { free, all });
    },
    say(line) {
      say.hidden = !line;
      say.textContent = line ? t(line.key, line.vars) : '';
    },
    buttons: show,
    running(on) {
      if (running === on) return;
      running = on;
      language = '';
      words();
    },
    evening(card) {
      evening.hidden = !card;
      if (!card) return;
      evening.replaceChildren(
        el('h2', { text: t('play.evening.title') }),
        el('p', { text: t('play.evening.happy', { happy: card.happy, visitors: card.visitors }) }),
        el('p', { text: t('play.evening.hearts', { count: card.hearts }) }),
        ...(card.next ? [el('p', { text: t('play.evening.next', { left: card.next.left }) })] : []),
        ...(card.opens ? [button('open', t('play.evening.opens'), () => callbacks.onOpen(card.opens), [
          el('span', { text: t('play.evening.opens') }),
        ])] : []),
        el('h3', { text: t('play.evening.tomorrow') }),
        el('div', { class: 'play-letters' }, card.letters.map((kind) => button(
          `letter-${kind}`, t(`play.letter.${kind}`), () => callbacks.onLetter(kind), [el('span', { text: t(`play.letter.${kind}`) })],
        ))),
        button('evening-back', t('play.evening.back'), () => callbacks.onSun(DAY - 100, 'end'), [
          el('span', { text: t('play.evening.back') }),
        ]),
      );
    },
    guest(card) {
      guest.hidden = !card;
      if (!card) return;
      guest.replaceChildren(
        el('h3', { text: card.name ?? t('play.visitor', { n: card.n + 1 }) }),
        el('p', { text: t(card.now.key, card.now.vars) }),
      );
    },
    dispose() {
      root.remove();
    },
  };
  return ui;
}
