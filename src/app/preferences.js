/** @file Apply the saved choices to the page, the sound and the picture. */

import { detectLocale, setLocale } from '../i18n/index.js';
import { applyCalm } from '../ui/base/calm.js';

/**
 * @param {import('../contracts.js').Save} save
 * @param {import('../contracts.js').Save|null} previous the save these parts got last, null at the start
 * @param {{ audio: import('../contracts.js').Audio, painter: import('../contracts.js').Painter|null }} parts
 */
export function applyPreferences(save, previous, { audio, painter }) {
  setLocale(save.localeChosen ? save.locale : detectLocale());
  applyCalm(save.calm === true);
  document.documentElement.classList.toggle('left-handed', Boolean(save.leftHanded));
  audio.setMix(save.mix);
  audio.setMuted(save.muted);
  // Only a change is passed on: setting 'auto' again would undo a step down.
  if (painter && save.quality !== (previous?.quality ?? 'auto')) {
    if (save.quality === 'high' || save.quality === 'middle' || save.quality === 'low') painter.setQuality(save.quality);
  }
}
