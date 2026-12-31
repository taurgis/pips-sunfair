/**
 * @file The story of the first day (docs/onboarding.md section 2): the first animals come, one balloon, tapped, the sun
 * goes back in sight, the stall comes, and the same animal eats. coach-balloon.js finds it; coach-lessons.js shows the
 * gestures.
 */
import { lotOf } from '../core/park/stays.js';
import { RIDES, THINGS } from '../shared/catalog/index.js';
import { HEIGHT_PX } from '../shared/iso.js';
import { createFirstBalloon } from './coach-balloon.js';
import { frame } from './coach-frame.js';
import { createGaze } from './coach-gaze.js';
import { createTour } from './coach-tour.js';
import { foodStands, rides } from './coach-lessons.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Balloon} Balloon */

/**
 * The balloon waits for all three rides, or until the sun went this many ticks on after the first. In ticks and not in
 * seconds: in a day that goes faster it comes sooner too, never hundreds of ticks late.
 */
const PATIENCE = 100;
/** After the third ride stands, so many ticks there is only the park to look at. */
const SETTLE = 14;
/** After the animal left the counter, Pip still says it for so many ticks. */
const LATE = 60;
/** So long before the counter the view comes closer again, and so long it stays after, in ticks. */
const EARLY = 4;
const HOLD = 12;
/** So long the view stays close to the animal that got hungry, in seconds. */
const ASKS = 8;
/** The sun goes back at least this far to the first balloon, in ticks: less would hardly be seen. */
const LEAST = 40;
/** The first time that the sun goes back it takes this long, after the view has had so long to go out, in seconds. */
export const FIRST_ROLL = 2.4;
export const GOES_OUT = 1.5;
/** The gate, in tiles. */
const GATE = /** @type {[number, number]} */ ([32.5, 62]);
/** As close as the view is for that, at most, on a phone and on a tablet. */
const WIDE = () => (window.innerWidth < 700 ? 0.7 : 1.1);

/**
 * @param {Desk} desk
 * @param {{
 *   learnt(name: string): boolean, mark(name: string): void,
 *   tell(event: any, how?: { still?: () => boolean }): void, speak(event: any): void,
 *   hand: ReturnType<typeof import('../ui/play/coach-hand.js').createHand>,
 *   glad: ReturnType<typeof import('../ui/play/coach-glad.js').createGlad>,
 *   ring: ReturnType<typeof import('../ui/play/coach-glad.js').createRing>,
 *   walking(): boolean,
 *   free(asked?: boolean): boolean,
 * }} pip `walking`: the child walks along with an animal. `free`: the view may move now (coach-quiet.js)
 */
export function createStory(desk, { learnt, mark, tell, speak, hand, glad, ring, walking, free }) {
  const first = createFirstBalloon(desk);
  const gaze = createGaze(desk, ring, free);
  let tapped = false;
  /** The seconds the view has left close to the animal that asks. */
  let asking = 0;
  /** The view was with the animal as it got hungry, and it is at the counter now. */
  let seen = false;
  let eating = false;
  /** When the view goes out after the counter. */
  let until = 0;
  /** Its visit at the counter. */
  let counter = null;
  /** The animal has had its ice cream, or a stall stood before there was a balloon. */
  let fed = false;
  /** The seconds since then. */
  let ate = 0;
  /** The view went along with the first who came; null until it is known whether a ride stood already. */
  let came = /** @type {boolean|null} */ (null);
  let helped = 0;
  /** The ticks that the sun went on since the first ride stood, and since all three did. */
  let since = 0;
  let full = 0;
  /** Where the sun stood the last time. @type {number|null} */
  let last = null;

  /** The animal of the story, where it is now. */
  const animal = () => first.balloon();
  const there = () => desk.plan?.where(first.pick.n, desk.t, /** @type {any} */ ({})) ?? null;

  const tour = createTour(desk, gaze, { animal, walking, free: () => free() });
  /** The first ride stands: the view goes along with the first who gets on it, all the way there, once. */
  function comes() {
    if (came || !desk.plan || walking() || rides(desk).length !== 1) return;
    let soonest = null;
    const spot = /** @type {any} */ ({});
    for (let n = 0; n < desk.plan.count; n++) {
      const leg = desk.plan.visitor(n).legs.find((one) => one.kind === 'ride' && one.from > desk.t);
      if (leg && (!soonest || leg.from < soonest.from) && desk.plan.where(n, desk.t, spot)) soonest = { n, from: leg.from };
    }
    if (soonest) came = tour.come(soonest.n, soonest.from);
  }

  /** The rides, the gate and the animal where it is and where it got hungry, all in one view: it is seen to walk back. */
  function wide() {
    const { n, lead, x, y } = first.pick;
    /** @type {[number, number][]} */
    const places = [GATE, [x, y]];
    for (const ride of rides(desk)) {
      const lot = lotOf(ride);
      places.push([lot.x, lot.y], [lot.x + lot.w, lot.y + lot.h]);
    }
    for (const t of [desk.t, lead]) {
      const at = desk.plan?.where(n, t, /** @type {any} */ ({}));
      if (at) places.push([at.x, at.y]);
    }
    gaze.wide(frame(desk, places, { closest: WIDE() }));
  }

  /**
   * The sun goes back to before the animal got hungry. The first time it has to be seen: the view goes out, and stands
   * still while the sun rolls; only then does it go to the animal.
   */
  function turnBack() {
    const { lead } = first.pick;
    asking = 0;
    tour.stop();
    wide();
    desk.sun.turn(lead, { long: FIRST_ROLL, hold: GOES_OUT });
  }

  /** All three rides stand and nothing is asked yet: close to the first who go round, once. */
  let looked = false;
  function looks() {
    if (looked || desk.park.state.cart !== 0 || walking()) return;
    looked = tour.ride();
  }

  /** It got hungry: close to it for a moment, with the ring that stays on it until it has eaten. */
  function asks(wanted = false) {
    tour.stop();
    seen = true;
    asking = ASKS;
    gaze.mark(there);
    gaze.look(animal, wanted);
  }

  /** The animal and the place for the stall together, after a tap on the balloon or on Pip. @param {import('./coach-balloon.js').Pick} pick */
  function show({ lot }) {
    tour.stop();
    asking = 0;
    gaze.mark(there);
    gaze.back(() => {
      const at = animal();
      return at && { x: (at.x + lot.x + lot.w / 2) / 2, y: (at.y + lot.y + lot.h / 2) / 2 };
    }, true);
  }

  /** @param {Balloon} balloon @returns {boolean} whether it was the balloon of the story */
  function tap(balloon) {
    if (!first.pick || balloon.visitors?.[0] !== first.pick.n) return false;
    tapped = true;
    seen = true;
    mark('balloon');
    hand.hide();
    show(first.pick);
    return true;
  }

  /** The stall stands: the view goes with the animal, comes close at the counter, and it is glad. */
  function eats() {
    mark('stall');
    const stall = desk.park.state.things.find((thing) => thing.until === undefined && THINGS[thing.kind]?.serves === 'hungry');
    const leg = first.served(stall.opens);
    if (!leg) return;
    if (!eating && desk.t >= leg.from - EARLY && desk.t <= leg.to && free()) {
      eating = true;
      counter = leg;
      tour.stop();
      asking = 0;
      gaze.mark(there);
      gaze.look(animal);
    }
    // It has what it came for in its paws: now the words.
    if (desk.t >= leg.to) {
      // The view could not come to the counter: it goes after the animal all the same, later.
      if (!eating) [eating, counter] = [true, leg];
      tell('stall', { still: () => desk.t >= leg.to && desk.t <= leg.to + LATE });
      const { n } = first.pick;
      const spot = /** @type {any} */ ({});
      glad.show(() => (desk.plan?.where(n, desk.t, spot) ? desk.painter.toScreen(spot.x, spot.y, 1.6) : null));
      fed = true;
      until = leg.to + HOLD;
    }
  }

  /** The giant who is to be looked at when the view is free, in the park where the cloud blew away. */
  let due = /** @type {{ x: number, y: number, up: number, of: object }|null} */ (null);

  /** The view goes out again when its moment is over. @param {number} dt seconds */
  function watch(dt) {
    if (asking > 0) {
      asking -= dt;
      if (asking <= 0) gaze.back();
    }
    if (fed && eating && (desk.t >= until || desk.t < until - HOLD - EARLY)) {
      eating = false;
      // Unless the sun was turned back meanwhile: then the view just goes out again.
      if (desk.t >= until) tour.walk(first.pick.n, counter.to);
      else {
        gaze.mark(null);
        gaze.back();
      }
    }
    tour.step(dt);
    // Who walks along with somebody is not pulled away: the balloon waits at the edge.
    if (first.shown && !seen && !fed && free() && !walking()) asks();
    gaze.step(dt);
  }

  return {
    first,
    /** Somebody wakes this morning (evening.js). @param {{ kind: string, x: number, y: number }|null|undefined} giant */
    wake(giant) {
      const size = giant && RIDES[giant.kind];
      due = size ? { x: giant.x + size.cx, y: giant.y + size.cy, up: (size.tall * HEIGHT_PX) / 2, of: desk.island } : null;
    },
    /** After day one only the view is stepped. @param {number} dt seconds */
    view(dt) {
      if (due && due.of !== desk.island) due = null;
      if (due && tour.giant(due)) {
        due = null;
        tell('wake');
      }
      tour.step(dt);
      gaze.step(dt);
    },
    get tapped() { return tapped; },
    /** The animal has eaten, so many seconds ago; -1 before. */
    get ate() { return fed ? ate : -1; },
    /** Whether this is the balloon of the story and the child has not tapped it yet. @param {Balloon} balloon */
    isFirst: (balloon) => !tapped && Boolean(first.pick) && balloon.visitors?.[0] === first.pick.n,
    turnBack,
    /** The balloon hangs or its animal has not eaten yet: nothing else is suggested meanwhile. */
    get running() { return first.shown && !fed; },
    /** The sun waits: the child has tapped the balloon and not yet answered it. */
    get waiting() { return tapped && !foodStands(desk); },
    tap,
    /** The view is off to see a ride. */
    get touring() { return tour.running; },
    /** A finger anywhere ends that. */
    touched() {
      tour.interrupt();
      gaze.touched();
    },
    /** The child looks somewhere else: the view stays where it is put, only not so close. */
    letGo() {
      asking = 0;
      gaze.back();
    },
    /** The day is over. */
    rest() {
      tour.forget();
      gaze.reset();
    },
    reset() {
      first.reset();
      tapped = false;
      tour.forget();
      gaze.reset();
      asking = 0;
      seen = false;
      looked = false;
      came = null;
      eating = false;
      fed = false;
      ate = 0;
      helped = 0;
      since = 0;
      full = 0;
      last = null;
    },
    /** @param {number} dt seconds */
    step(dt) {
      // A park that is opened again with its ride: nobody is seen to come for the first time.
      came ??= rides(desk).length > 0;
      // A sun that is turned back counts nothing.
      const passed = last === null ? 0 : Math.max(0, desk.t - last);
      last = desk.t;
      if (rides(desk).length) since += passed;
      if (desk.park.state.cart === 0) full += passed;
      watch(dt);
      if (fed) ate += dt;
      // Before anything is known of the balloon: the first ones come at once.
      else if (!first.shown) comes();
      if (fed || (learnt('balloon') && !first.shown)) return;
      first.step();
      if (!first.pick) return;
      if (!first.shown) {
        looks();
        // A stall that stands already: the child knew, so the lines are skipped.
        if (foodStands(desk)) {
          mark('balloon');
          mark('stall');
          fed = true;
        } else if (desk.t >= Math.max(first.pick.tick, first.pick.lead + LEAST) && rides(desk).length && !first.searching
          && (desk.park.state.cart === 0 ? full >= SETTLE : since >= PATIENCE)) {
          first.show();
          // The first balloon of all is never passed by in a hurry.
          desk.sun.slow();
        }
      } else if (foodStands(desk)) eats();
    },
    /** The balloons of the first day: exactly one, the one of the story. @param {Balloon[]} list @param {boolean} quiet */
    balloons(list, quiet) {
      // Seen in an earlier visit: what the day itself holds, one at most.
      if (learnt('balloon') && !first.shown) return list.slice(0, 1);
      const one = quiet || fed || !first.shown ? null : first.balloon();
      if (!one) return [];
      // It stays with its animal, pink from when the stall stands that it gets its ice cream from.
      const stall = foodStands(desk) && desk.park.state.things.find((thing) => thing.until === undefined && THINGS[thing.kind]?.serves === 'hungry');
      const leg = stall && first.served(stall.opens);
      return [leg ? { ...one, help: { thing: stall.id, x: one.x, y: one.y, from: stall.opens, until: leg.to, who: one.visitors } } : one];
    },
    /**
     * Pip is tapped while the balloon hangs: one step for each tap, and the third puts the stall down.
     * @returns {boolean} false when the ordinary help has to do it
     */
    help() {
      if (!first.shown || !first.pick || fed || foodStands(desk)) return false;
      const { lot } = first.pick;
      helped = (helped % 3) + 1;
      const balloon = first.balloon();
      if (helped === 1) {
        asks(true);
        speak('balloon');
        hand.show({ key: 'balloon-0' });
        return true;
      }
      if (!tapped) {
        turnBack();
        tap(balloon);
      }
      desk.building.tab('stalls');
      show(first.pick);
      if (helped === 2) {
        desk.view.ghost({ kind: 'icecream', x: lot.x, y: lot.y, fits: true, face: lot.face });
        speak('hungry');
        hand.show({ key: 'item-icecream' });
      } else if (desk.building.ask({ do: 'thing', kind: 'icecream', x: lot.x, y: lot.y })) {
        desk.building.tab(null);
      }
      return true;
    },
  };
}
