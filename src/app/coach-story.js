/**
 * @file The story of the first day (docs/onboarding.md section 2): one balloon, tapped, the sun goes back, the
 * stall comes, and the same animal eats. coach-balloon.js finds it; coach-lessons.js shows the gestures.
 */
import { THINGS } from '../shared/catalog/index.js';
import { createFirstBalloon } from './coach-balloon.js';
import { foodStands, rides } from './coach-lessons.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Balloon} Balloon */

/** The balloon waits for all three rides, or this long after the first, in seconds. */
const PATIENCE = 60;
/** After the animal left the counter, Pip still says it for so many ticks. */
const LATE = 60;

/**
 * @param {Desk} desk
 * @param {{
 *   learnt(name: string): boolean, mark(name: string): void,
 *   tell(event: any, how?: { still?: () => boolean }): void, speak(event: any): void,
 *   hand: ReturnType<typeof import('../ui/play/coach-hand.js').createHand>,
 *   glad: ReturnType<typeof import('../ui/play/coach-glad.js').createGlad>,
 * }} pip
 */
export function createStory(desk, { learnt, mark, tell, speak, hand, glad }) {
  const first = createFirstBalloon(desk);
  let tapped = false;
  /** The view follows the animal to the counter, until the child looks somewhere else. */
  let following = false;
  /** The animal has had its ice cream, or a stall stood before there was a balloon. */
  let fed = false;
  let helped = 0;
  let since = 0;

  /** The camera to where the stall comes. */
  function show({ lot }) {
    desk.camera.centre(lot.x + lot.w / 2, lot.y + lot.h / 2);
  }

  /** @param {Balloon} balloon @returns {boolean} whether it was the balloon of the story */
  function tap(balloon) {
    if (!first.pick || balloon.visitors?.[0] !== first.pick.n) return false;
    tapped = true;
    following = true;
    mark('balloon');
    hand.hide();
    show(first.pick);
    return true;
  }

  /** The stall stands: the view goes with the animal, and at the counter it is glad. */
  function eats() {
    mark('stall');
    const stall = desk.park.state.things.find((thing) => thing.until === undefined && THINGS[thing.kind]?.serves === 'hungry');
    const leg = first.served(stall.opens);
    if (!leg) return;
    if (following && !desk.sun.dragging) {
      const at = first.balloon();
      desk.camera.centre(at.x, at.y);
    }
    if (desk.t >= leg.from && desk.t <= leg.to + LATE) tell('stall', { still: () => desk.t >= leg.from && desk.t <= leg.to + LATE });
    if (desk.t >= leg.to) {
      const { n } = first.pick;
      const spot = /** @type {any} */ ({});
      glad.show(() => (desk.plan?.where(n, desk.t, spot) ? desk.painter.toScreen(spot.x, spot.y, 1.6) : null));
      fed = true;
      following = false;
    }
  }

  return {
    first,
    get tapped() { return tapped; },
    /** The balloon hangs or its animal has not eaten yet: nothing else is suggested meanwhile. */
    get running() { return first.shown && !fed; },
    /** The sun waits: the child has tapped the balloon and not yet answered it. */
    get waiting() { return tapped && !foodStands(desk); },
    tap,
    /** The child looks somewhere else: the view stays where it is put. */
    letGo() {
      following = false;
    },
    reset() {
      first.reset();
      tapped = false;
      following = false;
      fed = false;
      helped = 0;
      since = 0;
    },
    /** @param {number} dt seconds */
    step(dt) {
      if (rides(desk).length) since += dt;
      if (fed || (learnt('balloon') && !first.shown)) return;
      first.step();
      if (!first.pick) return;
      if (!first.shown) {
        // A stall that stands already: the child knew, so the lines are skipped.
        if (foodStands(desk)) {
          mark('balloon');
          mark('stall');
          fed = true;
        } else if (desk.t >= first.pick.tick && rides(desk).length && (desk.park.state.cart === 0 || since >= PATIENCE) && !first.searching) {
          first.show();
        }
      } else if (foodStands(desk)) eats();
    },
    /** The balloons of the first day: exactly one, the one of the story. @param {Balloon[]} list @param {boolean} quiet */
    balloons(list, quiet) {
      // Seen in an earlier visit: what the day itself holds, one at most.
      if (learnt('balloon') && !first.shown) return list.slice(0, 1);
      const one = quiet || fed || !first.shown ? null : first.balloon();
      return one ? [one] : [];
    },
    /**
     * Pip is tapped while the balloon hangs: one step for each tap, and the third puts the stall down.
     * @returns {boolean} false when the ordinary help has to do it
     */
    help() {
      if (!first.shown || !first.pick || fed || foodStands(desk)) return false;
      const { lead, lot } = first.pick;
      helped = (helped % 3) + 1;
      const balloon = first.balloon();
      if (helped === 1) {
        desk.camera.centre(balloon.x, balloon.y);
        speak('balloon');
        hand.show({ key: 'balloon-0' });
        return true;
      }
      if (!tapped) {
        desk.sun.turn(lead);
        tap(balloon);
      }
      desk.building.tab('stalls');
      show(first.pick);
      if (helped === 2) {
        desk.view.ghost({ kind: 'icecream', x: lot.x, y: lot.y, fits: true });
        speak('hungry');
        hand.show({ key: 'item-icecream' });
      } else if (desk.building.ask({ do: 'thing', kind: 'icecream', x: lot.x, y: lot.y })) {
        desk.building.tab(null);
        following = true;
      }
      return true;
    },
  };
}
