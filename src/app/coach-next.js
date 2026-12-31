/**
 * @file The rides that are still on the cart on day one (docs/onboarding.md): when the story of the ice cream is over and
 * nothing is built for a while, Pip points at Build and offers one. He never insists, and a child that builds by itself
 * does not hear it. The last one he offers once more among his suggestions (coach-suggest.js).
 */
import { RIDES, THINGS } from '../shared/catalog/index.js';

/** @typedef {import('./game.js').Desk} Desk */

/** So long nothing was built before he offers, and so long the screen was not touched, in seconds. */
const STILL = 30;
const HANDS_OFF = 5;
/** The offer is over once the hand has shown it for so long. */
const SHOWN = 8;
/** With the card of somebody who is followed open, the screen rests this long first: the child is watching. */
const WATCHED = 20;

/**
 * @param {Desk} desk
 * @param {{
 *   learnt(name: string): boolean, mark(name: string): void, tab: () => (string|null), idle: () => number, busy: () => boolean,
 *   walking: () => boolean, gestures: ReturnType<typeof import('./coach-gestures.js').createGestures>, wiggle(): void,
 * }} know `busy`: the story runs. `walking`: the card of somebody who is followed is open, and the tray is behind it
 */
export function createNext(desk, { learnt, mark, tab, idle, busy, walking, gestures, wiggle }) {
  let built = -1;
  let still = 0;
  /** The offer that runs, and how many rides stood when it began. @type {{ id: 'another', from: number }|null} */
  let offer = null;

  const standing = () => desk.park.state.rides.filter((ride) => ride.until === undefined);
  const fed = () => learnt('stall') || desk.park.state.things.some((thing) => thing.until === undefined && THINGS[thing.kind]?.serves === 'hungry');

  /** @returns {{ id: 'another', from: number }|null} */
  function begin() {
    const id = 'another';
    const from = standing().length;
    if (learnt(id) || still < STILL || idle() < (walking() ? WATCHED : HANDS_OFF) || busy() || desk.building.holds || !fed()) return null;
    // A second ride that nobody asked for: this child finds the cart by itself.
    if (from !== 1) return null;
    return { id, from };
  }

  return {
    /** @param {number} dt seconds */
    step(dt) {
      const now = desk.park.state.rides.length + desk.park.state.things.length;
      still = now === built ? still + dt : 0;
      built = now;
    },
    /** Another park, or another day. */
    forget() {
      built = -1;
      offer = null;
    },
    /** @param {number} day @returns {import('./coach-lessons.js').Lesson|null} */
    now(day) {
      if (day !== 1 || desk.park.state.cart < 1) return null;
      if (!offer) {
        offer = begin();
        // The number on the cart wiggles once, as the ride is offered.
        if (offer) wiggle();
      }
      if (!offer) return null;
      const { id, from } = offer;
      if (learnt(id) || standing().length > from) {
        mark(id);
        offer = null;
        still = 0;
        return null;
      }
      // The tray is behind the card of who is followed: first the hand closes it.
      if (walking()) return { id, say: id, phase: 'close', once: SHOWN, hand: { key: 'follow' } };
      const chosen = desk.building.chosen;
      if (chosen && RIDES[chosen]) {
        const at = gestures.freeSpot(chosen);
        return { id, say: id, phase: 'place', once: SHOWN, hand: at ? { at } : null };
      }
      const kind = desk.park.state.known.find((one) => RIDES[one] && !RIDES[one].track && !RIDES[one].once
        && !standing().some((ride) => ride.kind === one));
      // The hand finds its own way there: Build first, then the rides, then this one (ui/play/tray-way.js).
      return kind ? { id, say: id, phase: tab() === 'rides' ? 'item' : 'way', once: SHOWN, hand: { key: `item-${kind}` } } : null;
    },
  };
}
