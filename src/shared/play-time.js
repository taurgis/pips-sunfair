/**
 * @file The play limits a grown-up can set, and what today's counters say.
 *
 * The sums are pips-engine's; here is what is different in a game of days.
 * Nothing here changes the save.
 */

import { localDay, today as todayOf } from 'pips-engine/platform/play-time.js';

export { EXTRA_MINUTES, LIMIT_CHOICES, limitReached, localDay, minutesToday } from 'pips-engine/platform/play-time.js';

/** A break is a nudge after so many days in the park. */
export const BREAK_CHOICES = Object.freeze([0, 1, 2, 3]);

/** A pause this long, in days, and the game welcomes the child back (docs/lasting.md section 2). */
export const PAUSE_DAYS = 7;

/** @returns {number} whole local days from the day `from` (YYYY-MM-DD) to now; NaN when `from` is no day */
export function daysSince(from, now = new Date()) {
  return Math.round((Date.parse(localDay(now)) - Date.parse(from)) / 86_400_000);
}

/** @returns {Object} a copy of today's counters, with the days of this game */
export const today = (save, now = new Date()) => todayOf(save, now, 'days');
