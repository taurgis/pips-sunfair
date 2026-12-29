/** @file The play limits of pips-engine, for a game that counts days in the park. */

import { createPlayLimits } from 'pips-engine/platform/play-limits.js';

export const dayLimits = createPlayLimits({ counts: 'days' });
