/**
 * @file The five switches a child may change, as the first settings page and the
 * accessibility part of the grown-ups corner both show them. The last one, the
 * balloons, is Sunfair's own.
 */

import { t } from '../../i18n/index.js';
import { deviceIsCalm } from '../base/calm.js';

/** A balloon on its string, in the place of a name of `ui/base/icons.js`. */
function balloon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'settings-icon settings-icon--balloon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M12 2c4 0 6.5 3 6.5 6.4 0 4.1-3.4 7.1-6.5 7.1s-6.5-3-6.5-7.1C5.5 5 8 2 12 2z'
    + 'M12 15.5l-1.1 1.7h2.2zM12 17.2c-2.4 1.5 2.4 3 0 4.8M9 8.2c.2-1.6 1.3-2.8 2.8-3.1');
  svg.append(path);
  return svg;
}

/**
 * @param {{ save(): Object, change(patch: Object): void, hasVoice(): boolean }} screen
 * @returns {Record<'sound'|'readAloud'|'calm'|'leftHanded'|'balloons', { key: string,
 *   drawing: import('../base/icons.js').IconName|SVGElement, label: string, on: boolean, state: string,
 *   fixed: boolean, help: string, onToggle(): void }>} `fixed` cannot be changed here
 */
export function childSwitches(screen) {
  const save = screen.save();
  const make = (key, drawing, on, patch, { fixed = false, state, help = `settings.${key}Help` } = {}) => ({
    key, drawing, on, fixed, help: t(help), label: t(`settings.${key}`),
    state: t(state ?? (on ? 'settings.on' : 'settings.off')),
    onToggle: () => screen.change(patch),
  });
  const device = deviceIsCalm();
  // Without a voice of its own for this language the device cannot read, whatever the switch says.
  const voice = screen.hasVoice();
  return {
    sound: make('sound', save.muted ? 'soundOff' : 'soundOn', !save.muted, { muted: !save.muted, soundChosen: true }),
    readAloud: make('readAloud', 'read', voice && save.readAloud, { readAloud: !save.readAloud },
      voice ? {} : { fixed: true, help: 'settings.noVoice' }),
    calm: make('calm', 'calm', device || Boolean(save.calm), { calm: !save.calm },
      device ? { fixed: true, state: 'settings.device' } : {}),
    leftHanded: make('leftHanded', 'leftHand', Boolean(save.leftHanded), { leftHanded: !save.leftHanded },
      { help: 'settings.leftHandHelp' }),
    balloons: make('balloons', balloon(), save.balloons !== false, { balloons: save.balloons === false }),
  };
}
