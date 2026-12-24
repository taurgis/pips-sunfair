/**
 * @file Coming and going (D1). Where the sun stands is kept with the island, so that who closes the game at any moment
 * finds the park as it was left: what was put down at two o'clock is not gone at the next visit.
 */

/** While a park is open the sun is kept this often: a page that is closed tells nobody. */
const EVERY_S = 10;
const field = (free) => (free ? 'freeSun' : 'sun');

/** @param {import('./game.js').Desk} desk @param {{ keep(extra: Object): void }} hooks stores the island that is open */
export function createVisit(desk, { keep }) {
  let waited = 0;
  let kept = 0;

  /** The field of the island that says where its sun stands now. */
  const now = () => {
    kept = Math.floor(desk.t);
    return { [field(desk.island.free)]: kept };
  };

  return {
    now,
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
