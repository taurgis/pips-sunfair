/**
 * @file The view goes to see a ride in use: after the ice cream with the animal to the ride it walks to, or to a ride
 * where somebody sits when that walk is long (docs/onboarding.md section 2), and on the morning after a cloud blew away
 * to the giant who wakes there. A finger ends it at once. While the view is the child's (coach-quiet.js) none starts, and
 * one that waits for a ride goes on waiting.
 */
import { TICKS_PER_SECOND } from '../shared/clock.js';
import { fromPixel, toPixel } from '../shared/iso.js';
import { WAKING } from '../shared/elephant/wake.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {{ x: number, y: number }} At */

/** A walk to the next ride that takes longer than this is not watched, in seconds. */
const WALK = 20;
/** So long the view stays with a ride, and so long after the animal has got on, in seconds. */
const LOOKS = 7;
const BOARDED = 5;
/** So long before somebody gets on, the view may go to their ride; and so long it waits for such a one, in seconds. */
const SOON = 10;
const WAIT = 20;

/**
 * @param {Desk} desk
 * @param {ReturnType<typeof import('./coach-gaze.js').createGaze>} gaze
 * @param {{ animal(): (At|null), walking(): boolean, free(): boolean }} story `walking`: the child walks along with
 *   somebody itself. `free`: the view may move now
 */
export function createTour(desk, gaze, { animal, walking, free }) {
  /**
   * `board`: the tick at which the animal gets on, `who`: that animal when it is not the one of the story. `wait`:
   * seconds for a ride in use. `left`: seconds of looking.
   */
  let tour = /** @type {{ board?: number, who?: () => (At|null), wait?: number, left?: number }|null} */ (null);

  /**
   * Where somebody sits on a ride, or gets on one in a moment: who is on now before who has yet to, then the nearest to
   * `near`. Or null. @param {At|null} near @returns {At|null}
   */
  function riding(near) {
    let best = null;
    let least = Infinity;
    const spot = /** @type {any} */ ({});
    const last = desk.t + SOON * TICKS_PER_SECOND;
    for (let n = 0; n < (desk.plan?.count ?? 0); n++) {
      const leg = desk.plan.visitor(n).legs.find((one) => one.kind === 'ride' && one.to > desk.t && one.from <= last);
      if (!leg || !desk.plan.where(n, Math.max(desk.t, leg.from) + 1, spot)) continue;
      const score = (leg.from > desk.t ? 1000 : 0) + (near ? Math.hypot(spot.x - near.x, spot.y - near.y) : 0);
      if (score < least) [best, least] = [{ x: spot.x, y: spot.y }, score];
    }
    return best;
  }

  const busy = () => !free() || walking();

  /** Closer to a ride in use, if there is one. @param {At|null} [near] @returns {boolean} */
  function ride(near = null) {
    const at = busy() ? null : riding(near);
    if (!at) return false;
    tour = { left: LOOKS };
    gaze.look(() => at);
    return true;
  }

  /**
   * A giant gets up: the view goes to her and stays until she stands, as far away as the child had it. She is tall, so
   * the middle is half her height above where she lies, and not moved to show more open land (framing.js).
   * @param {At & { up: number }} at `up`: in pixels of the largest size @returns {boolean}
   */
  function giant({ x, y, up }) {
    if (busy()) return false;
    tour = { left: WAKING + 1 };
    const [px, py] = toPixel(.../** @type {[number, number]} */ (desk.painter.seen?.(x, y) ?? [x, y]));
    const [u, v] = fromPixel(px, py - up);
    const [mx, my] = desk.painter.back?.(u, v) ?? [u, v];
    gaze.back(() => ({ x: mx, y: my, whole: true }));
    return true;
  }

  function stop() {
    if (!tour) return;
    tour = null;
    gaze.mark(null);
    gaze.back();
  }

  /**
   * The first who come to the first ride: the view goes with one of them until it gets on.
   * @param {number} n @param {number} from the tick at which it does @returns {boolean}
   */
  function come(n, from) {
    if (busy()) return false;
    const spot = /** @type {any} */ ({});
    const who = () => (desk.plan?.where(n, desk.t, spot) ? { x: spot.x, y: spot.y } : null);
    tour = { board: from, who };
    gaze.look(who);
    return true;
  }

  return {
    giant,
    ride,
    come,
    stop,
    /** A finger ends the looking, not the waiting for something to look at. */
    interrupt() {
      if (tour?.wait === undefined) stop();
    },
    get running() { return tour !== null; },
    /** Without a word to the view: another park, or the evening. */
    forget() {
      tour = null;
    },
    /** The animal leaves the counter. @param {number} n @param {number} from the tick at which it left */
    walk(n, from) {
      const next = desk.plan?.visitor(n).legs.find((leg) => leg.kind === 'ride' && leg.from >= from);
      if (next && (next.from - desk.t) / TICKS_PER_SECOND <= WALK && !busy()) {
        tour = { board: next.from };
        gaze.look(animal);
        return;
      }
      gaze.mark(null);
      gaze.back();
      tour = { wait: WAIT };
    },
    /** @param {number} dt seconds */
    step(dt) {
      if (!tour) return;
      if (busy()) {
        if (tour.wait === undefined) stop();
      } else if (tour.board !== undefined) {
        if (desk.t < tour.board) return;
        // It is on: the view rests on the ride, not on the seat that goes round.
        const at = (tour.who ?? animal)();
        gaze.mark(null);
        if (at) gaze.look(() => at);
        tour = { left: BOARDED };
      } else if (tour.wait !== undefined) {
        tour.wait -= dt;
        if (!ride(animal()) && tour.wait <= 0) tour = null;
      } else {
        tour.left -= dt;
        if (tour.left <= 0) stop();
      }
    },
  };
}
