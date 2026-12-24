/**
 * @file The one balloon of the first day (docs/onboarding.md section 2). It hangs over one hungry animal, a rabbit
 * when one is hungry, and stays with it until it has its ice cream. The place that Pip points at is one where that
 * very animal gets one: the day is worked out for it beforehand, a little on every frame.
 */
import { planDay } from '../core/day/index.js';
import { createPark } from '../core/park/index.js';

/** @typedef {import('./game.js').Desk} Desk */
/** `tick`: when it was missed; `lead`: where the sun goes back to; `lot`: where the stall comes. */
/** @typedef {{ n: number, tick: number, lead: number, x: number, y: number, lot: { x: number, y: number, w: number, h: number } }} Pick */

/** So long it works on one frame, in milliseconds. */
const SLICE = 4;
/** So many hungry ones are tried, at most. */
const MOST = 4;
/** How far before the trouble the sun goes back, in ticks, and how far further the animal walks on. */
const BACK = [30, 80];
const AHEAD = [0, 40, 80, 120];
/** Among those who miss their food within so many ticks of the first, one who stands free is taken. */
const SOON = 60;
/** So near, in tiles, the ring would hold somebody else too. */
const BY = 0.9;

/** How badly somebody is hidden at the tick of their trouble: the others close by, and more for a line. */
function crowded(plan, { visitor: n, tick }) {
  const me = plan.where(n, tick, /** @type {any} */ ({}));
  if (!me) return Infinity;
  let by = plan.visitor(n).legs.some((leg) => leg.kind === 'queue' && leg.from <= tick && tick < leg.to) ? 100 : 0;
  const other = /** @type {any} */ ({});
  for (let k = 0; k < plan.count; k++) {
    if (k !== n && plan.where(k, tick, other) && Math.hypot(other.x - me.x, other.y - me.y) < BY) by++;
  }
  return by;
}

/**
 * Looks for a hungry one and a place for the ice cream where it gets one. Every `yield` gives the frame back.
 * @param {import('../contracts.js').Park} park @param {import('../contracts.js').DayPlan} plan
 * @param {number|null} only that animal, once it has the balloon
 */
function* search(park, plan, only = null) {
  const hungry = plan.troubles.filter((trouble) => trouble.need === 'hungry' && (only === null || trouble.visitor === only));
  const rabbits = hungry.filter((trouble) => plan.visitor(trouble.visitor).animal === 'rabbit');
  const pool = rabbits.length ? rabbits : hungry;
  const soon = pool.filter((trouble) => trouble.tick <= pool[0].tick + SOON).map((trouble) => ({ trouble, by: crowded(plan, trouble) }));
  const list = soon.sort((a, b) => a.by - b.by).slice(0, MOST).map(({ trouble }) => trouble);
  let fallback = null;
  for (const trouble of list) {
    for (const back of BACK) {
      const lead = Math.max(0, trouble.tick - back);
      const tried = new Set();
      for (const ahead of AHEAD) {
        const where = plan.where(trouble.visitor, lead + ahead, /** @type {any} */ ({}));
        if (!where) continue;
        const copy = createPark(park.state);
        copy.turnedTo(lead);
        const what = /** @type {const} */ ({ do: 'thing', kind: 'icecream', x: where.x, y: where.y });
        const answer = copy.can(what);
        if (answer.ok === false || !answer.lot || tried.has(`${answer.lot.x},${answer.lot.y}`)) continue;
        tried.add(`${answer.lot.x},${answer.lot.y}`);
        const pick = { n: trouble.visitor, tick: trouble.tick, lead, x: where.x, y: where.y, lot: answer.lot };
        fallback ??= pick;
        copy.ask(what, lead);
        const maker = planDay(copy.dayInput());
        while (!maker.step()) yield;
        if (maker.result().visitor(trouble.visitor).legs.some((leg) => leg.kind === 'stall' && leg.from >= lead)) return pick;
        yield;
      }
    }
  }
  return fallback;
}

/** @param {Desk} desk */
export function createFirstBalloon(desk) {
  /** @type {Pick|null} */
  let pick = null;
  /** The plan that was searched, and the search that is running. */
  let searched = null;
  let running = null;
  /** The balloon has been on the screen: from now on it stays with its animal. */
  let shown = false;

  function step() {
    if (!desk.plan) return;
    if (desk.plan !== searched) {
      searched = desk.plan;
      running = search(desk.park, desk.plan, shown ? pick?.n ?? null : null);
    }
    const until = performance.now() + SLICE;
    while (running) {
      const next = running.next();
      if (next.done) {
        // A new day without its trouble (the stall stands, say) keeps who it was.
        if (next.value) pick = next.value;
        else if (!shown) pick = null;
        running = null;
      } else if (performance.now() >= until) break;
    }
  }

  return {
    step,
    get pick() { return pick; },
    get searching() { return Boolean(running); },
    reset() {
      pick = null;
      searched = null;
      running = null;
      shown = false;
    },
    /** The balloon hangs from now on. */
    show() {
      shown = true;
    },
    get shown() { return shown; },
    /** The balloon where its animal is now, or where it was when it got hungry. @returns {import('../contracts.js').Balloon|null} */
    balloon() {
      if (!pick || !desk.plan) return null;
      const out = /** @type {any} */ ({});
      const at = desk.plan.where(pick.n, desk.t, out) ?? desk.plan.where(pick.n, pick.tick, out);
      const [x, y] = at ? [at.x, at.y] : [pick.x, pick.y];
      return { need: 'hungry', x, y, count: 1, first: pick.tick, lead: pick.lead, visitors: [pick.n] };
    },
    /** When the animal is at a counter today, from this tick on. */
    served(from) {
      if (!pick || !desk.plan) return null;
      return desk.plan.visitor(pick.n).legs.find((leg) => leg.kind === 'stall' && leg.from >= from) ?? null;
    },
  };
}
