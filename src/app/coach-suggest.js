/**
 * @file Day one when the lessons are over (docs/onboarding.md section 2): one suggestion at a time, each once, when
 * nothing was done for a while. The last ride on the cart, a photo, flowers, and when there is nothing left, that the
 * day can go on to the evening.
 */
import { UNHURRIED } from '../shared/clock.js';
import { RIDES } from '../shared/catalog/index.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('./coach-lessons.js').Lesson} Lesson */

/** So long nothing was touched or built, and so long since the last suggestion, in seconds. */
const STILL = 25;
/** A suggestion is over once the hand has shown it for so long, or after so long when there is nothing to point at. */
const SHOWN = 8;
const GIVEN_UP = 20;
/** What counts as flowers. */
const FLOWERS = new Set(['tulip', 'daisies', 'rose', 'lavender', 'foxglove', 'sun', 'pink', 'hydrangea', 'planter']);

/**
 * @param {Desk} desk
 * @param {{
 *   learnt(name: string): boolean, mark(name: string): void, idle: () => number, ready: () => boolean,
 *   walking: () => boolean, root: () => (HTMLElement|null), gestures: ReturnType<typeof import('./coach-gestures.js').createGestures>,
 * }} know `ready`: what had to be learnt first is learnt or has been offered
 */
export function createSuggest(desk, { learnt, mark, idle, ready, walking, root, gestures }) {
  /** @type {Lesson|null} */
  let now = null;
  /** How long nothing was built, and how long no suggestion was made. */
  let still = 0;
  let quiet = 0;
  let built = -1;

  const standing = () => desk.park.state.rides.filter((ride) => ride.until === undefined);
  const flowers = () => desk.park.state.things.some((thing) => thing.until === undefined && FLOWERS.has(thing.kind));
  const photos = () => desk.state().save.islands[desk.island.n]?.album?.length ?? 0;
  const there = (key) => Boolean(root()?.querySelector?.(`[data-key="${key}"]:not([hidden])`));
  const make = (id, hand) => /** @type {Lesson} */ ({ id, say: id, once: SHOWN, patience: GIVEN_UP, hand });

  /**
   * What is in the tray is behind the card of who is followed: the hand closes that first. And what the hand showed is
   * taken: then it shows where that may stand.
   * @param {Lesson} lesson @returns {Lesson}
   */
  function held(lesson) {
    if (!('key' in lesson.hand) || !lesson.hand.key.startsWith('item-')) return lesson;
    // A flower stays in the hand, for more of them, and the day waits as long as it is: the cross lets go.
    if (lesson.id === 'flowers' && flowers()) return { ...lesson, phase: 'shut', hand: { key: there('drop') ? 'drop' : 'tray-close' } };
    if (walking()) return { ...lesson, phase: 'close', hand: { key: 'follow' } };
    const { chosen } = desk.building;
    if (lesson.hand.key !== `item-${chosen}`) return lesson;
    const at = gestures.freeSpot(chosen, RIDES[chosen] ? 'ride' : 'thing');
    return { ...lesson, phase: 'place', hand: at ? { at } : null };
  }

  /** @returns {Lesson|null} the first suggestion that there is still to make */
  function choose() {
    if (!learnt('onemore') && desk.park.state.cart >= 1 && standing().length >= 2) {
      const kind = desk.park.state.known.find((one) => RIDES[one] && !RIDES[one].track && !RIDES[one].once
        && !standing().some((ride) => ride.kind === one));
      if (kind) return make('onemore', { key: `item-${kind}` });
    }
    if (!learnt('photo') && !photos() && there('photo')) return make('photo', { key: 'photo' });
    if (!learnt('flowers') && !flowers()) return make('flowers', { key: 'item-tulip' });
    if (!learnt('ahead') && desk.sun.pace === 1 && desk.t < UNHURRIED) return make('ahead', { key: 'fast' });
    return null;
  }

  /** Whether the child did what was suggested, by itself or because of it. */
  function done(id) {
    if (learnt(id)) return true;
    if (id === 'onemore') return desk.park.state.cart === 0;
    if (id === 'photo') return photos() > 0;
    if (id === 'flowers') return flowers() && desk.building.chosen !== 'tulip';
    return desk.sun.pace > 1;
  }

  function over() {
    mark(now.id);
    now = null;
    quiet = 0;
  }

  return {
    /** @param {number} dt seconds */
    step(dt) {
      const count = desk.park.state.rides.length + desk.park.state.things.length;
      still = count === built ? still + dt : 0;
      built = count;
      quiet += dt;
    },
    forget() {
      now = null;
      still = 0;
      quiet = 0;
      built = -1;
    },
    /** What was shown long enough, or nobody could be shown: it is not made again. */
    end() {
      if (now) over();
    },
    /** @param {number} day @returns {Lesson|null} */
    now(day) {
      if (day !== 1) return null;
      if (now) {
        if (!done(now.id)) return held(now);
        over();
        return null;
      }
      if (idle() < STILL || still < STILL || quiet < STILL || desk.building.holds || !ready()) return null;
      now = choose();
      return now && held(now);
    },
  };
}
