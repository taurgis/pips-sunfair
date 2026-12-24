// What visitors want and how they choose. All numbers in one place. 100 ticks is an hour in the park.
import { rnd } from './ways.js';
export const KINDS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
/** How wild somebody likes it, 0 to 2.4: the middle of its kind, and how far one can be from it. A child can learn this: mice are shy, ducks dare. */
export const NERVE = { mid: [1.2, 0.9, 1.7, 0.3, 0.7, 2.2], spread: 0.45 };
export const R = {
  pages: 5,          // rides in a booklet
  dare: 0.9,         // so much wilder than you like is still fun
  short: 65, long: 110, // a line that takes less than this is short; one that takes more is too long to join
  sight: 60,         // steps from which somebody notices something new
  curious: 0.6,      // this share of those who see it goes there at once
  smell: 40,         // steps somebody walks for food, drink or a toilet
  family: 2,         // sizes of a family: from two, this many kinds
  asFamily: 20,      // a family walks so much further for a stall, and can wait so much longer before it is missed
  grace: 40,         // ticks somebody only thinks of food before it is missed
  serve: 14,         // ticks at a stall
  bored: 130,        // ticks in line until somebody sits down
  look: 30,          // ticks on a bench
  ahead: 12,         // on a path it decides so long before it arrives
  apart: 8,          // ticks between the visitors that a new ride brings
  retry: 6,          // ticks before somebody who can go nowhere tries once more
  again: 20,         // taste from which somebody wants the same once more
};
export const NEED = { hungry: 'food', thirsty: 'drink', wc: 'wc' };
export const nerveOf = (n, kind, day) => Math.min(2.4, Math.max(0, NERVE.mid[kind] + (rnd(n, 2, day) - 0.5) * 2 * NERVE.spread));
export const taste = (n, id, wild, nerve) => rnd(n, id, 17) * 70 - Math.abs(wild - nerve) * 34;
/** The line in three steps, as a child sees it: short, middling, too long. */
export const looks = (wait) => (wait > R.long ? 2 : wait > R.short ? 1 : 0);
/** Would go to something new at once when it is in sight. */
export const sees = (v, q) => q.wild <= v.nerve + R.dare && rnd(v.n, q.id, 31) < R.curious;
/**
 * The next ride. Rules in a fixed order; the first that gives something is the whole reason, and the picture above the head.
 * list: [{ i, wild, id, steps, wait, full, fresh }] of the rides that exist now. v: { n, nerve, book, been, saw }.
 */
export function choose(v, list) {
  const dares = (q) => q.wild <= v.nerve + R.dare; const last = v.been[v.been.length - 1]; let best = null, m = 1e9;
  const pick = (ok, cost) => { best = null; m = 1e9; for (const q of list) { if (q.full || looks(q.wait) === 2 || !ok(q)) continue; const c = cost(q); if (c < m) { m = c; best = q; } } return best; };
  const near = (q) => q.steps + looks(q.wait) * 45; const been = (q) => v.been.includes(q.i);
  // 1. Something new was built, and it can be seen from here.
  if (pick((q) => q.fresh && !been(q) && sees(v, q) && q.steps < R.sight, (q) => q.steps)) return { i: best.i, why: 'new' };
  // 2. A page of the booklet, the nearest one with a short line.
  if (pick((q) => v.book.includes(q.i) && !been(q), near)) return { i: best.i, why: 'book' };
  // 3. Room somewhere else that it dares, or once more what was very nice.
  if (pick((q) => q.i !== last && dares(q) && (!been(q) || taste(v.n, q.id, q.wild, v.nerve) > R.again), (q) => near(q) + (been(q) ? 25 : 0))) return { i: best.i, why: been(best) ? 'again' : 'room' };
  if (pick((q) => q.i !== last && dares(q), near)) return { i: best.i, why: 'room' };
  return null; }
/** The booklet: what somebody likes best of all there is on arrival. */
export const booklet = (n, nerve, rides) => rides.map((q) => [taste(n, q.id, q.wild, nerve), q.i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, R.pages).map((q) => q[1]);
