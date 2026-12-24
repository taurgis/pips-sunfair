/**
 * @file What app/ puts over the start screen: the card for when today's play time
 * is up, and the question to a grown-up after a crash. The sum that the card after
 * a level asks for more time is here too. Until `app/menus.js` passes the
 * callbacks, nothing is shown.
 */

import './prompts.css';
import { getLocale, registerMessages, t } from '../../i18n/index.js';
import { EXTRA_MINUTES } from '../../shared/play-time.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { openGate } from '../base/gate.js';
import { icon } from '../base/icons.js';
import { openLayer } from '../base/layer.js';
import messages from './messages.js';

registerMessages('prompts', messages);

/** @type {import('../../contracts.js').Prompts} */
const NOTHING = { askGrownUp() {}, tired() {}, added() {}, crash() {} };

/**
 * @param {import('../../contracts.js').PromptCallbacks} [callbacks]
 * @returns {import('../../contracts.js').Prompts}
 */
export function createPrompts(callbacks) {
  if (!callbacks) return NOTHING;
  const { onLayer, onReadAloud, canReadAloud, privacyPage = () => '' } = callbacks;
  /** A dialog that the device's back button also closes. */
  function dialog(label, children, look = 'prompt') {
    const opened = /** @type {ReturnType<typeof openDialog>} */ (openLayer(onLayer, 'prompt', (leave) => openDialog({
      label,
      closeLabel: t('base.close'),
      onClose: leave,
    })));
    opened.card.append(el('div', { class: look }, children));
    return opened;
  }

  /** A button that closes the card it is on, and then does its work. */
  function closing(opened, button, then) {
    button.addEventListener('click', () => {
      opened().close();
      then();
    });
    return button;
  }

  const labelled = (key, drawing, text, look = 'btn--small') => el('button', { class: `btn ${look}`, 'data-key': key }, [
    icon(drawing, 'prompt'), el('span', { text }),
  ]);

  return {
    /** @param {() => void} onPass runs only after the right answer */
    askGrownUp(onPass) {
      openLayer(onLayer, 'gate', (leave) => openGate({ onPass, onClose: leave }));
    },
    /** @param {{ onMoreTime(): void }} actions the way to more time, behind the sum */
    tired({ onMoreTime }) {
      let card = null;
      const text = t('prompts.tired');
      const children = [icon('moon', 'prompt'), el('p', { text })];
      if (canReadAloud()) {
        children.push(el('button', {
          class: 'btn', 'data-key': 'read-aloud', text: t('prompts.readAloud'), onClick: () => onReadAloud(text),
        }));
      }
      children.push(closing(() => card, labelled('more-time', 'lock', t('base.rest.more')), onMoreTime));
      card = dialog(text, children);
    },
    /** A grown-up gave more time on the card above. @param {{ onPlay(): void }} actions */
    added({ onPlay }) {
      let card = null;
      const text = t('base.rest.added', { count: EXTRA_MINUTES });
      card = dialog(text, [
        icon('clock', 'prompt'),
        el('p', { text }),
        closing(() => card, labelled('rest-play', 'play', t('prompts.play'), 'btn--primary'), onPlay),
      ]);
    },
    /** The switch is in the grown-ups corner, so `answers` leads there or says no. */
    crash(answers) {
      if (!answers) return;
      const { onGrownups, onNo } = answers;
      let card = null;
      const text = t('prompts.crashPrompt');
      const page = privacyPage();
      // What is sent and to whom, readable at the moment of the question. A new tab keeps the game.
      const link = page ? [el('a', {
        class: 'prompt-link', 'data-key': 'privacy', href: `${page}#${getLocale()}`,
        target: '_blank', rel: 'noopener', text: t('prompts.privacyLink'),
      })] : [];
      card = dialog(text, [
        el('p', { text }),
        ...link,
        // Side by side where there is room, so that a phone on its side does not scroll.
        el('div', { class: 'prompt-answers' }, [
          closing(() => card, el('button', { class: 'btn', 'data-key': 'crash-no', text: t('prompts.crashDismiss') }), onNo),
          closing(() => card, labelled('crash-open', 'lock', t('prompts.crashOpen'), ''), onGrownups),
        ]),
      ], 'prompt prompt--words');
    },
  };
}
