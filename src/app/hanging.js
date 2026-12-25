/**
 * @file The balloons over the park: those of the plan that hang by now, each over its place or at the edge of the
 * screen with a hand pointing to it, and heard when a new one comes up.
 */

/** @typedef {import('./game.js').Desk} Desk */

/** Balloons at once: fewer on a phone. */
const most = () => (Math.min(window.innerWidth, window.innerHeight) < 600 ? 2 : 3);

/**
 * @param {Desk} desk
 * @param {object} parts
 * @param {() => boolean} parts.quiet something lies on the screen that no balloon may cover
 * @param {(list: import('../contracts.js').Balloon[], quiet: boolean) => import('../contracts.js').Balloon[]} parts.pick
 *   which of them are shown (the first days hold some back)
 */
export function createHanging(desk, { quiet, pick }) {
  /** The balloons of the plan, gathered once for each plan and size of screen: that goes through every trouble. */
  const gathered = { plan: /** @type {Desk['plan']} */ (null), most: 0, list: /** @type {import('../contracts.js').Balloon[]} */ ([]) };
  function all() {
    const many = most();
    if (gathered.plan !== desk.plan || gathered.most !== many) {
      Object.assign(gathered, { plan: desk.plan, most: many, list: desk.plan?.balloons(many) ?? [] });
    }
    return gathered.list;
  }

  /** A grown-up can switch the balloons off; on the free island they are off until switched on. */
  const wanted = () => (desk.island.free ? desk.state().save.freeBalloons === true : desk.state().save.balloons !== false);

  /** The balloons of this park that have been heard coming up. @type {Set<string>} */
  const heard = new Set();

  return {
    /** Another park: what was heard in the last one does not count. */
    forget() {
      heard.clear();
    },
    /** On every frame. */
    draw() {
      const hidden = !wanted() || quiet();
      const shown = pick(hidden ? [] : all().filter((balloon) => balloon.first <= desk.t), hidden);
      for (const balloon of shown) {
        const key = `${balloon.need} ${balloon.first}`;
        if (!heard.has(key) && desk.sun.running) desk.audio.sfx('balloon');
        heard.add(key);
      }
      desk.ui.balloons(shown.map((balloon) => {
        const [x, y] = desk.painter.toScreen(balloon.x, balloon.y, 1.5);
        // The play screen moves it where no button is (ui/play/balloons.js).
        const off = x < 0 || x > window.innerWidth || y < 0 || y > window.innerHeight;
        return { balloon, at: /** @type {[number, number]} */ ([x, y]), edge: off };
      }));
    },
  };
}
