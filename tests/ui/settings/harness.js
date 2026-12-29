/** The settings dialog on the fake browser, with callbacks that note what was asked. */
import { settingsHarness } from 'pips-engine/testing/settings.js';
import { getLocale, setLocale } from '../../../src/i18n/index.js';
import { createSettings } from '../../../src/ui/settings/index.js';

export const { freshSave, solveSum, typeSum, setUp } = settingsHarness({
  createSettings, getLocale, setLocale,
  // Calm follows the device, the balloons are on, and a day in the park is what is counted.
  save: (save) => ({ ...save, calm: null, balloons: true, playToday: { day: '', seconds: 0, bonus: 0, days: 0, sinceBreak: 0 } }),
});
