/**
 * @file The buttons that say a line again are never dead. With sound off the first tap offers to put it on and the next
 * one does, and reads (pips-engine's `ui/play/sound-offer.js`); without a voice Pip chirps the line. Without a voice
 * and with sound off there is nothing to offer, and no button.
 */
import 'pips-engine/ui/play/sound-offer.css';
import './speaker.css';
import { createSoundOffer } from 'pips-engine/ui/play/sound-offer.js';
import { t } from '../../i18n/index.js';

/** @typedef {import('../../contracts.js').Line} Line */

/**
 * One for every place that has such a button.
 *
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {() => void} tapped after every tap: the offer may have come or gone
 */
export function createSpeaker(callbacks, tapped) {
  const sound = callbacks.speaker;
  /** The line of the last tap. @type {Line|null} */
  let line = null;
  const offer = sound ? createSoundOffer({
    canReadAloud: () => sound.canReadAloud(),
    readingSilenced: () => sound.readingSilenced(),
    onSoundOn: () => sound.onSoundOn(),
    onPipSay: (words) => sound.onPipSay(words),
    onReadAloud: () => callbacks.onRead?.(line),
  }) : null;

  /** @param {Line} next */
  function tap(next) {
    line = next;
    if (offer) offer.tap(t(next.key, next.vars));
    else callbacks.onRead?.(next);
    tapped();
  }
  // The offer looks like a button and answers like one.
  offer?.node.addEventListener('click', () => line && tap(line));

  return {
    /** To put where the line is, after it. */
    nodes: offer ? [offer.node] : [],
    tap,
    /** Draw the offer as things are now. @param {HTMLElement} place @param {Line|null} now */
    show(place, now) {
      offer?.show(place, now ? t(now.key, now.vars) : '');
    },
    /** There is something a tap can do. */
    get shown() { return !sound || !sound.muted() || sound.readingSilenced(); },
    /** The speaker is struck through while the sound is off. */
    get icon() { return sound?.muted() ? 'soundOff' : 'soundOn'; },
  };
}
