/** @file When a photo was taken, in words: the day of the park and the hour. */
import { t } from '../../i18n/index.js';
import { FIRST_HOUR, TICKS_PER_HOUR } from '../../shared/clock.js';

/** @param {{ day: number, t: number }} photo */
export const whenOf = ({ day, t: tick }) => t('album.when', { day, hour: FIRST_HOUR + Math.floor(tick / TICKS_PER_HOUR) });
