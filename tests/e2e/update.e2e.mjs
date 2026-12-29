/**
 * The update path in a real browser (pips-engine's test kit): a new version is served while the game is open. It must
 * not reload in plain sight, over a dialog or over a park, and the settings and everything of the other Pip games on
 * the same origin stay.
 */
import { updateTests } from 'pips-engine/testing/browser/update.mjs';
import { sanitize } from '../../src/platform/save-shape.js';
import { exportSave } from '../../src/platform/store.js';

updateTests({
  folder: 'pips-sunfair',
  saveKey: 'pip-sunfair.v1',
  // The lightest picture: a browser without a graphics chip draws the park slowly.
  save: exportSave(sanitize({ soundChosen: true, muted: true, quality: 'low' })),
  kept: { quality: 'low', leftHanded: true, calm: true },
  others: {
    storage: {
      'pip-pocket-forts.v2': 'of Pocket Forts', 'pip-wind-ups.v1': 'of Wind-Ups', 'pip-fireflies.v1': 'of Fireflies',
      'pip-starfish.v1': 'of Starfish', 'pip-penguins.v1': 'of Penguins', 'pip-burrow.v1': 'of Burrow',
    },
    folders: ['pips-pocket-forts', 'pips-wind-ups', 'pips-fireflies', 'pips-starfish', 'pips-penguins', 'pips-burrow'],
  },
  settings: { choose: ['leftHanded', 'calm'], classes: ['left-handed', 'calm'] },
});
