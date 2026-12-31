/**
 * @file "How it works", the book in Pip's backpack (docs/explaining.md section 5): a tile for each topic, and its card with
 * a small moving picture, one line, the speaker and "Show me". It opens as the album does, and is fetched when it is first
 * opened. What Pip then shows in the park is app/guide.js.
 */
import 'pips-engine/ui/base/more-below.css';
import './guide.css';
import { watchMore } from 'pips-engine/ui/base/more-below.js';
import { registerMessages, t } from '../../i18n/index.js';
import { isCalm } from '../base/calm.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { openLayer } from '../base/layer.js';
import messages from './messages.js';
import { demo } from './pictures.js';

registerMessages('guide', messages);

/** @typedef {import('../../contracts.js').Line} Line */
/** @typedef {import('./topics.js').Topic & { fresh?: boolean }} Tile */

/**
 * The words of a topic as one line, for the speaker and for Pip. `part`: only the first or the second of two.
 * @param {Tile} topic @param {boolean} free the free island @param {'first'|'more'} [part] @returns {Line}
 */
export function lineOf({ id, more }, free, part) {
  if (free && id in messages.nl.free) return { key: `guide.free.${id}` };
  if (part === 'more') return { key: `guide.more.${id}` };
  if (!more || part === 'first') return { key: `guide.line.${id}` };
  return { key: 'guide.both', vars: { first: t(`guide.line.${id}`), more: t(`guide.more.${id}`) } };
}

/** How many lines a topic has. @param {Tile} topic @param {boolean} free */
export const linesOf = ({ id, more }, free) => (more && !(free && id in messages.nl.free) ? 2 : 1);

/**
 * @param {{
 *   onLayer: (kind: string, onBack: () => void) => () => void, onRead?: (line: Line) => void, onClose(): void,
 *   onShow(id: string): void, onOpened(id: string): void,
 *   picture: (name: string) => Element, speaker(redraw: () => void): {
 *     nodes: HTMLElement[], tap(line: Line): void, show(place: HTMLElement, line: Line): void, shown: boolean, icon: string },
 * }} callbacks `picture` and `speaker` are the play screen's own, handed in
 */
export function createBook(callbacks) {
  const { picture } = callbacks;
  /** @type {ReturnType<typeof openDialog>|null} */
  let dialog = null;
  /** What is in the dialog. */
  let body = /** @type {HTMLElement|null} */ (null);
  let unmore = () => {};
  /** @type {{ topics: Tile[], free: boolean, canShow(id: string): boolean }} */
  let now = { topics: [], free: false, canShow: () => false };
  /** The line on the card that is open, and how to draw its speaker. */
  let redraw = () => {};
  const speaker = callbacks.speaker(() => redraw());

  function tile(topic) {
    const name = t(`guide.name.${topic.id}`);
    return el('button', {
      class: 'btn guide-tile', 'data-key': `guide-${topic.id}`, 'aria-label': topic.fresh ? t('guide.fresh', { name }) : name,
      onClick: () => card(topic),
    }, [
      picture(topic.art), el('span', { class: 'guide-name', text: name }), ...(topic.fresh ? [el('span', { class: 'guide-dot', 'aria-hidden': 'true' })] : []),
    ]);
  }

  /** All tiles. @param {string} [from] the topic that was open: the focus comes back to it */
  function tiles(from) {
    redraw = () => {};
    body.replaceChildren(el('h2', { text: t('guide.title') }), el('div', { class: 'guide-grid' }, now.topics.map(tile)));
    /** @type {HTMLElement|null} */ (body.querySelector?.(`[data-key="guide-${from}"]`) ?? null)?.focus?.();
  }

  /** One card. @param {Tile} topic */
  function card(topic) {
    if (topic.fresh) {
      topic.fresh = false;
      callbacks.onOpened(topic.id);
    }
    const line = lineOf(topic, now.free);
    const words = linesOf(topic, now.free) === 2
      ? [lineOf(topic, now.free, 'first'), lineOf(topic, now.free, 'more')] : [line];
    const read = el('button', { class: 'btn btn--small guide-read', 'data-key': 'guide-read', 'aria-label': t('play.read'), onClick: () => speaker.tap(line) });
    const say = el('div', { class: 'guide-say' }, [read, ...speaker.nodes]);
    redraw = () => {
      read.hidden = !callbacks.onRead || !speaker.shown;
      read.replaceChildren(icon(speaker.icon, 'play'));
      speaker.show(say, line);
    };
    redraw();
    const all = el('button', { class: 'btn btn--small guide-all', 'data-key': 'guide-all', onClick: () => tiles(topic.id) }, [
      el('span', { text: t('guide.all') }),
    ]);
    const show = now.canShow(topic.id) ? el('button', {
      class: 'btn btn--primary guide-show', 'data-key': 'guide-show',
      onClick: () => {
        dialog.close();
        callbacks.onShow(topic.id);
      },
    }, [icon('hand', 'play'), el('span', { text: t('guide.show') })]) : null;
    body.replaceChildren(
      el('h2', { text: t(`guide.name.${topic.id}`) }),
      el('div', { class: 'guide-one' }, [
        demo(topic.id, { picture, calm: isCalm(), free: now.free, words: { before: t('guide.before'), after: t('guide.after') } }),
        ...words.map((one) => el('p', { class: 'guide-line', text: t(one.key, one.vars) })),
        say, ...(show ? [show] : []), all,
      ]),
    );
    (show ?? all).focus?.();
  }

  return {
    get open() { return Boolean(dialog); },
    /** @param {typeof now} next */
    show(next) {
      now = next;
      if (!dialog) {
        dialog = openLayer(callbacks.onLayer, 'guide', (leave) => openDialog({
          label: t('guide.title'),
          closeLabel: t('base.close'),
          cardClass: 'guide-card',
          onClose: () => {
            unmore();
            leave();
            dialog = null;
            body = null;
            callbacks.onClose();
          },
        }));
        body = el('div', { class: 'guide' });
        dialog.card.append(body);
        unmore = watchMore(dialog.card, body);
      }
      tiles();
    },
    close() {
      dialog?.close();
    },
  };
}
