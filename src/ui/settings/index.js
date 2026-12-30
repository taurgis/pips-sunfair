/**
 * @file Settings, the language picker and the grown-ups corner (pips-engine), with this game's styles,
 * words and the parts only it has: the balloons, its picture qualities and breaks counted in park days.
 */

import './settings.css';
import '../base/dialog.js';
import '../base/gate.js';
import '../base/icons.js';
import './corner.css';
import 'pips-engine/ui/settings/progress.css';
import 'pips-engine/ui/settings/volume.css';
import { registerMessages, t } from '../../i18n/index.js';
import { QUALITY_CHOICES } from '../../shared/settings.js';
import { BREAK_CHOICES } from '../../shared/play-time.js';
import { createSettings as createShared } from 'pips-engine/ui/settings/index.js';
import messages from './messages.js';

registerMessages('settings', messages);

/** The balloon switch, after the others a child has. */
function balloons(save, change) {
  const on = save.balloons !== false;
  return [{
    key: 'balloons', drawing: 'balloon', label: t('settings.balloons'), help: t('settings.balloonsHelp'),
    on, state: t(on ? 'settings.on' : 'settings.off'), onToggle: () => change({ balloons: !on }),
  }];
}

const LOOK = {
  switches: balloons,
  qualities: QUALITY_CHOICES.map((id) => ({ id, text: `settings.quality${id[0].toUpperCase()}${id.slice(1)}` })),
  breaks: BREAK_CHOICES,
  // What a day of play counts here: the days in the park.
  counts: 'days',
};

/**
 * @param {HTMLElement} [root] dialogs are mounted on the body
 * @param {import('../../contracts.js').SettingsCallbacks} [callbacks]
 * @returns {import('../../contracts.js').Screen}
 */
export function createSettings(root, callbacks) {
  return createShared(root, callbacks, LOOK);
}
