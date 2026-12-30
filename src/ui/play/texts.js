/** @file The words of the play screen over those of pips-engine, which has the shared ones in every language. */
import shared from 'pips-engine/ui/play/messages.js';
import { mergeMessages } from '../../i18n/index.js';
import own from './messages.js';

export default mergeMessages(shared, own);
