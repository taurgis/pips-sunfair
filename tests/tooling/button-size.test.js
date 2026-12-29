/** No CSS file may make a button smaller than 44 px. */
import { buttonSizeRules } from 'pips-engine/testing/code-rules.js';
import { repo } from '../helpers/files.mjs';

buttonSizeRules({ repo });
