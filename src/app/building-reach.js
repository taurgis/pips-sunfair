/**
 * @file What a stall, a bin or a bench helps, shown on the paths while one is in the hand or chosen: what those that stand
 * there reach already, what this one reaches, and where somebody missed it. It asks the day (core/day/reach.js) and decides nothing.
 */
import { createReach, reachesFor } from '../core/day/reach.js';
import { TILES } from '../shared/iso.js';

/** @typedef {import('../contracts.js').Thing} Thing */

/** Where one was missed so near to where another was, in tiles, one picture says it. */
const TOGETHER = 1.5;

/** All tiles of these lists. @param {Uint8Array[]} lists */
function union(lists) {
  const all = new Uint8Array(TILES);
  for (const list of lists) for (let i = 0; i < TILES; i++) if (list[i] && all[i] !== 1) all[i] = list[i];
  return all;
}

/** @param {import('./game.js').Desk} desk */
export function createReachLight(desk) {
  /** What is on the screen now: made again only when one of these changes. @type {any[]} */
  let shown = [];
  /** @type {ReturnType<typeof createReach>|null} */
  let reach = null;
  /** The park that `reach` and `each` are of. */
  let park = null;
  let tick = -1;
  /** thing → what it reaches. @type {Map<number, Uint8Array>} */
  const each = new Map();
  /** All that was reached at the last park, and for which need, to see what a change added. */
  let before = { need: /** @type {string|null} */ (null), park: /** @type {any} */ (null), all: /** @type {Uint8Array|null} */ (null) };

  function hide() {
    if (!shown.length) return;
    shown = [];
    before = { need: null, park: null, all: null };
    desk.view.reach?.(null);
  }

  const reachOf = (thing, t) => {
    if (!each.has(thing.id)) each.set(thing.id, reach(thing, t));
    return each.get(thing.id);
  };

  /** Where somebody missed it by now. Not where something reaches that came later: that is mended. */
  function spotsOf(need, things, t, gives) {
    const spots = [];
    for (const one of desk.plan?.troubles ?? []) {
      if (one.tick > desk.seen) break;
      if (one.need !== need || things.some((thing) => thing.opens >= one.tick && reachOf(thing, t)[one.tile])) continue;
      const [x, y] = [(one.tile % 64) + 0.5, Math.floor(one.tile / 64) + 0.5];
      if (spots.some((other) => Math.hypot(other.x - x, other.y - y) < TOGETHER)) continue;
      spots.push({ x, y, held: Boolean(gives?.[one.tile]) });
    }
    return spots;
  }

  return {
    /**
     * On every frame. @param {{ kind?: string|null, id?: number|null, hand: boolean, stands?: Thing, ways?: number[] }} what
     * `hand`: it is in the hand, else it is only chosen; `id`: which one it is when it is one of the park; `stands`: where it
     * would come, with the path that grows
     */
    step({ kind, id = null, hand, stands, ways }) {
      const need = kind ? reachesFor(kind) : null;
      if (!need || !desk.view.reach || !desk.park) return hide();
      const { state } = desk.park;
      const t = Math.floor(desk.t);
      const now = [need, state, id, hand, stands?.tile, stands?.face, stands?.gate, desk.plan, t];
      if (now.every((value, i) => value === shown[i])) return undefined;
      shown = now;
      if (park !== state || tick !== t) {
        each.clear();
        if (park !== state) reach = createReach(desk.park.dayInput(), desk.park.world);
        [park, tick] = [state, t];
      }
      const all = state.things.filter((thing) => reachesFor(thing.kind) === need && !thing.shut
        && thing.opens <= t && (thing.until === undefined || thing.until > t));
      const mine = all.find((thing) => thing.id === id);
      const others = all.filter((thing) => thing !== mine || !hand);
      const have = union(others.map((thing) => reachOf(thing, t)));
      const gives = hand && stands ? reach(stands, t, ways) : mine ? reachOf(mine, t) : null;
      const grew = before.need === need && before.park !== state && before.all;
      const fresh = grew ? have.map((value, i) => (value === 1 && before.all[i] !== 1 ? 1 : 0)) : null;
      before = { need, park: state, all: union(all.map((thing) => reachOf(thing, t))) };
      // Nobody missed a bench: who waits long in a line is not helped by one.
      desk.view.reach({ need, have, gives, fresh: fresh?.includes(1) ? fresh : null, spots: spotsOf(need, others, t, hand ? gives : null) });
      return undefined;
    },
  };
}
