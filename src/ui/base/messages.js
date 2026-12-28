/** @file The texts of the words every screen uses: pips-engine's, with this game's own. */

import shared from 'pips-engine/ui/base/messages.js';
import { mergeMessages } from '../../i18n/index.js';
import own from './own-messages.js';

export default mergeMessages(shared, own);
