/** @file What every part of `ui/base` sets up once: the engine's texts with this game's own words, focus ring and face. */

import 'pips-engine/ui/base/register.js';
import { registerMessages } from '../../i18n/index.js';
import drawMessages from './draw-messages.js';
import messages from './messages.js';

registerMessages('base', messages);
registerMessages('draw', drawMessages);
