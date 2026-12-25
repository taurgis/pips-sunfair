/**
 * @file What a balloon is answered with: what was put down against it while it hung, and who gets something there.
 * The day is worked out ahead, so this is what will really happen and never a guess (docs/research/happy.md).
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N } from '../../shared/iso.js';

/** @typedef {import('../../contracts.js').Balloon} Balloon */
/** @typedef {import('../../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../../contracts/balloons.js').BalloonAnswer} BalloonAnswer */

/** Somebody who is there within so many ticks, a minute, came for what was put down. */
export const SOON = 100;
/** Somebody who wants the same so near the balloon belongs to it, in tiles. */
const ROUND = 10;
/** So near each other, in tiles, troubles hang in one balloon. */
export const NEAR = 6.5;
/** Shade, a roof or a bin helps by standing there: so many ticks later it has. */
const STANDS = 5;
/** What somebody does at a thing or a ride that is for them. */
const VISITS = new Set(['stall', 'sit', 'queue']);

const near = (dx, dy, far) => dx * dx + dy * dy <= far * far;

/** Who comes to which thing, and when: gathered once for a plan, and only when something was put down today. */
function visitsOf(plan) {
  /** @type {Map<number, { n: number, from: number, to: number }[]>} */
  const visits = new Map();
  for (let n = 0; n < plan.count; n++) {
    for (const { kind, at, from, to } of plan.visitor(n).legs) {
      if (at === undefined || !VISITS.has(kind)) continue;
      if (!visits.has(at)) visits.set(at, []);
      visits.get(at).push({ n, from, to });
    }
  }
  return visits;
}

/** @param {Pick<DayPlan, 'input'|'count'|'visitor'|'where'|'troubles'>} plan */
export function createAnswers(plan) {
  let visits = null;
  const spot = /** @type {import('../../contracts.js').Whereabouts} */ ({});

  /** Those of this balloon who get something at this thing, the first served first. */
  function comes(balloon, thing) {
    visits ??= visitsOf(plan);
    const until = Math.max(thing.opens, balloon.first) + SOON;
    const seen = new Set();
    return (visits.get(thing.id) ?? []).filter(({ n, from }) => {
      if (from > until || seen.has(n)) return false;
      if (!balloon.visitors.includes(n)) {
        const at = plan.where(n, thing.opens, spot);
        if (!at || at.mood !== balloon.need || !near(at.x - balloon.x, at.y - balloon.y, ROUND)) return false;
      }
      seen.add(n);
      return true;
    }).sort((a, b) => a.to - b.to || a.n - b.n);
  }

  /** Whether somebody of this balloon stood within reach of it. */
  const covers = (balloon, x, y, reach) => plan.troubles.some((one) => one.need === balloon.need && balloon.visitors.includes(one.visitor)
    && near((one.tile % N) + 0.5 - x, Math.floor(one.tile / N) + 0.5 - y, reach));

  /**
   * The first thing that helped, of those that were put down from `since` on; null when nothing did.
   * @param {Balloon} balloon @returns {BalloonAnswer|null}
   */
  return function answer(balloon, since = balloon.first) {
    let best = /** @type {BalloonAnswer|null} */ (null);
    const earlier = (what) => what.opens > 0 && what.opens >= since && !(best && best.from <= what.opens);
    const visited = (what, x, y) => {
      const who = comes(balloon, what);
      if (who.length) best = { thing: what.id, x, y, from: what.opens, until: who[0].to, who: who.map(({ n }) => n) };
      return who.length > 0;
    };
    // Against a long wait another ride helps too.
    for (const ride of balloon.need === 'waiting' ? plan.input.rides : []) {
      if (earlier(ride)) visited(ride, ride.x + (RIDES[ride.kind]?.cx ?? 1), ride.y + (RIDES[ride.kind]?.cy ?? 1));
    }
    for (const thing of plan.input.things) {
      const spec = THINGS[thing.kind];
      const helps = spec?.serves === balloon.need || spec?.helps?.includes(balloon.need);
      if (!helps || !earlier(thing)) continue;
      const x = (thing.tile % N) + 0.5;
      const y = Math.floor(thing.tile / N) + 0.5;
      if ((spec.serves || spec.spots) && visited(thing, x, y)) continue;
      if (!spec.serves && covers(balloon, x, y, spec.reach ?? 2)) {
        best = { thing: thing.id, x, y, from: thing.opens, until: thing.opens + STANDS, who: [] };
      }
    }
    return best;
  };
}
