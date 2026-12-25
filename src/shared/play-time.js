/**
 * @file The play limits a grown-up can set, and what today's counters say.
 *
 * Nothing here changes the save. `platform/play-limits.js` works out new
 * counters and `app/state.js` keeps them.
 */

export const LIMIT_CHOICES = Object.freeze([0, 15, 30, 45, 60]);
/** A break is a nudge after so many days in the park. */
export const BREAK_CHOICES = Object.freeze([0, 1, 2, 3]);
/** Minutes a grown-up can add once the daily limit is reached. */
export const EXTRA_MINUTES = 15;

/** @returns {string} the local day as YYYY-MM-DD */
export function localDay(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A pause this long, in days, and the game welcomes the child back (docs/lasting.md section 2). */
export const PAUSE_DAYS = 7;

/** @returns {number} whole local days from the day `from` (YYYY-MM-DD) to now; NaN when `from` is no day */
export function daysSince(from, now = new Date()) {
  return Math.round((Date.parse(localDay(now)) - Date.parse(from)) / 86_400_000);
}

/** @returns {Object} a copy of today's counters; those of another day count for nothing */
export function today(save, now = new Date()) {
  const day = localDay(now);
  return save.playToday?.day === day ? { ...save.playToday } : { day, seconds: 0, bonus: 0, days: 0, sinceBreak: 0 };
}

/** @returns {number} whole minutes played today */
export function minutesToday(save, now = new Date()) {
  return Math.floor(today(save, now).seconds / 60);
}

/** @returns {boolean} true when today's time, extra time included, is used up */
export function limitReached(save, now = new Date()) {
  const limit = save.parental?.limitMin || 0;
  if (!limit) return false;
  const { seconds, bonus } = today(save, now);
  return seconds >= (limit + bonus) * 60;
}
