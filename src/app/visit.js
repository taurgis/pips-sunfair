/**
 * @file Coming and going (D1, D2). Where the sun stands is kept with the island, so that who closes the game at any moment
 * finds the park as it was left: what was put down at two o'clock is not gone at the next visit. The day on which the
 * island was last played is kept too, so that who was away for a week is welcomed back.
 */
import { PAUSE_DAYS, daysSince, localDay } from '../shared/play-time.js';

/** While a park is open the sun is kept this often: a page that is closed tells nobody. */
const EVERY_S = 10;
const field = (free) => (free ? 'freeSun' : 'sun');

/** @param {import('./game.js').Desk} desk @param {{ keep(extra: Object): void }} hooks stores the island that is open */
export function createVisit(desk, { keep }) {
  let waited = 0;
  let kept = 0;

  /** The fields of the island that say where its sun stands now, and that it was played today. */
  const now = () => {
    kept = Math.floor(desk.t);
    return { [field(desk.island.free)]: kept, played: localDay() };
  };

  return {
    now,
    /**
     * Whether island `n` was last played a week or more ago; to ask before anything of this visit is stored. A save
     * from before islands kept their day has the last day that was played at all.
     */
    away(n) {
      const { islands, playToday } = desk.state().save;
      const last = islands[n] ? islands[n].played ?? playToday?.day : '';
      return Boolean(last) && daysSince(last) >= PAUSE_DAYS;
    },
    /** Where the sun stood over this park. @param {import('./game.js').Desk['island']} island @returns {number} */
    sun: ({ n, free }) => desk.state().save.islands[n]?.[field(free)] ?? 0,
    /** Keep it, when it has moved. */
    keep() {
      waited = 0;
      if (Math.floor(desk.t) !== kept) keep(now());
    },
    /** On every frame. @param {number} dt seconds */
    step(dt) {
      waited += dt;
      if (waited >= EVERY_S) this.keep();
    },
  };
}
