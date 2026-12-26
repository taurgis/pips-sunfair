/**
 * @file Coming and going (D1, D2). Where the sun stands is kept with the island, so that who closes the game at any moment
 * finds the park as it was left: what was put down at two o'clock is not gone at the next visit. The day on which the
 * island was last played is kept too, so that who was away for a week is welcomed back.
 */
import { fieldsOf } from '../shared/beginnings.js';
import { PAUSE_DAYS, daysSince, localDay } from '../shared/play-time.js';
import { START, startSun } from './beginnings/index.js';

/** While a park is open the sun is kept this often: a page that is closed tells nobody. */
const EVERY_S = 10;
const field = ({ free, beginning }) => (free ? fieldsOf(beginning).sun : 'sun');

/**
 * Where the child looks when this park opens, or nothing for where every park opens.
 * @param {import('./game.js').Desk['island']} island
 */
export const opensAt = ({ free, beginning }) => (free && beginning ? START[beginning].at : undefined);

/** A ready-made park that nobody touched is shown alive: its sun runs until a finger takes it. Hands `shown` on. */
export function wake(desk, islands, shown) {
  const { n, free, beginning } = desk.island;
  if (free && beginning && !islands.card(n, beginning).changed) desk.sun.run(true);
  return shown;
}

/**
 * A park is left: how it looks is kept for the start screen or for its card, and drawn only when somebody asks. A card
 * that nobody changed keeps the picture that came with the game.
 */
export function left(desk, islands, onParkLeft) {
  const { n, free, beginning = null } = desk.island;
  if (free && !islands.card(n, beginning).changed) return;
  onParkLeft(n, () => desk.view.picture(window.innerWidth, window.innerHeight, true), free ? beginning ?? 'free' : undefined);
}

/** @param {import('./game.js').Desk} desk @param {{ keep(extra: Object): void }} hooks stores the island that is open */
export function createVisit(desk, { keep }) {
  let waited = 0;
  let kept = 0;

  /** The fields of the island that say where its sun stands now, and that it was played today. */
  const now = () => {
    kept = Math.floor(desk.t);
    return { [field(desk.island)]: kept, played: localDay() };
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
    /**
     * Where the sun stood over this park; over a card of which nothing is kept, where it opens.
     * @param {import('./game.js').Desk['island']} island @returns {number}
     */
    sun(island) {
      const stored = desk.state().save.islands[island.n];
      if (island.free && !stored?.[fieldsOf(island.beginning).park]) return startSun(island.beginning ?? null);
      return stored?.[field(island)] ?? 0;
    },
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
