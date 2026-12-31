/** @file Ticks and hours. A day is 1200 ticks, from 8:00 to 20:00. */

export const DAY_TICKS = 1200;
export const FIRST_HOUR = 8;
export const TICKS_PER_HOUR = 100;
/** When the sun runs by itself: a day takes about twelve minutes. */
export const TICKS_PER_SECOND = 1.7;
/** The speeds that the child can choose, as times the sun's own: 1, then these, then 1 again. */
export const SPEEDS = Object.freeze([1, 3, 6]);
/** From 19:00 the day goes by itself again: no balloon asks anything any more, and the evening is there to be seen. */
export const UNHURRIED = 1100;

export const clampTick = (t) => Math.max(0, Math.min(DAY_TICKS, t));
/** @returns {number} the hour on the clock, such as 13.5 */
export const hourOf = (t) => FIRST_HOUR + t / TICKS_PER_HOUR;
export const tickOf = (hour) => clampTick((hour - FIRST_HOUR) * TICKS_PER_HOUR);
export const isEvening = (t) => t >= DAY_TICKS;

/**
 * The tick at which something goes; what stays to the end of the day (tick 1200) never does: who rides along in the
 * evening is still under way after it.
 */
export const lasting = (to) => ((to ?? DAY_TICKS) >= DAY_TICKS ? Infinity : to);
