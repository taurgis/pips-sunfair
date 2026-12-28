/** @file The drawings of the interface, from pips-engine, with the two only this game has. */

import { addIcons } from 'pips-engine/ui/base/icons.js';

// The same arrow as `undo` the other way round: take back, and put back. And a balloon on its string,
// for the switch in the settings.
addIcons({
  redo: 'M15 5l5 5-5 5M20 10H10a6 6 0 0 0 0 12h3',
  balloon: 'M12 2c4 0 6.5 3 6.5 6.4 0 4.1-3.4 7.1-6.5 7.1s-6.5-3-6.5-7.1C5.5 5 8 2 12 2z'
    + 'M12 15.5l-1.1 1.7h2.2zM12 17.2c-2.4 1.5 2.4 3 0 4.8M9 8.2c.2-1.6 1.3-2.8 2.8-3.1',
});

export * from 'pips-engine/ui/base/icons.js';
