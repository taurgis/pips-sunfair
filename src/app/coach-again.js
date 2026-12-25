/**
 * @file After a pause the hands that show the gestures come back once, each when it is needed (docs/lasting.md section
 * 2): the child is there where the gesture is made and has not made it for a moment. Without words. What was asked for
 * again is in the island's `help` as `again-<gesture>`: 1 until it was shown or done, 9 after.
 */
import { RIDES } from '../shared/catalog/index.js';
import { trainsCome } from '../core/park/index.js';
import { rides } from './coach-lessons.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('./coach-lessons.js').Lesson} Lesson */

/** Each gesture, and the lesson after which a child knows it; putting down is known to everybody who has a park. */
const GESTURES = Object.freeze({ place: null, balloon: 'balloon', sun: 'sun', follow: 'follow', track: 'track', train: 'train', water: 'water' });
/** So long the child has to wait where the gesture is made, in seconds; and so long nothing has happened for the rest. */
const AT_HAND = 4;
const QUIET = 20;
/** So long the hand is seen before it counts as shown. */
const SEEN = 6;
/** A ride or thing on the strip. */
const STRIPS = new Set(['rides', 'stalls', 'green']);

export const againName = (gesture) => `again-${gesture}`;

/**
 * The marks to store when a child comes back after a pause. @param {(name: string) => boolean} learnt
 * @returns {Record<string, number>}
 */
export function askAgain(learnt) {
  return Object.fromEntries(Object.entries(GESTURES).filter(([, lesson]) => !lesson || learnt(lesson))
    .map(([gesture]) => [againName(gesture), 1]));
}

/**
 * @param {Desk} desk
 * @param {{
 *   wanted(name: string): boolean, done(name: string): void, gestures: ReturnType<typeof import('./coach-gestures.js').createGestures>,
 *   root: () => (HTMLElement|null), tab: () => (string|null), rail: () => string, ground: () => string, idle: () => number,
 * }} know
 */
export function createAgain(desk, know) {
  const { wanted, gestures, root } = know;
  const lesson = (gesture, hand, phase) => ({ id: againName(gesture), phase, hand, ...(phase === 'tab' ? {} : { once: SEEN }) });
  const ask = (gesture) => wanted(againName(gesture)) && know.idle() >= AT_HAND;

  /** @returns {Lesson|null} a ride or thing is on its way to the park */
  function place() {
    const tab = know.tab();
    if (!ask('place') || !STRIPS.has(tab)) return null;
    const chosen = desk.building.chosen;
    if (chosen) {
      const at = gestures.freeSpot(chosen, RIDES[chosen] ? 'ride' : 'thing');
      return at ? lesson('place', { at }, 'place') : null;
    }
    const item = /** @type {HTMLElement|null} */ (root()?.querySelector?.('[data-key^="item-"]:not([disabled])') ?? null);
    return item ? lesson('place', { key: item.getAttribute('data-key') }, 'tab') : null;
  }

  /** @returns {Lesson|null} */
  function balloon() {
    if (!ask('balloon') || !root()?.querySelector?.('[data-key="balloon-0"]')) return null;
    return lesson('balloon', { key: 'balloon-0' });
  }

  /** @returns {Lesson|null} a line for the coaster, a round for the train, or one of water */
  function draw() {
    if (know.tab() === 'path') return know.ground() === 'water' && ask('water') ? lesson('water', gestures.pond()) : null;
    if (know.tab() !== 'track') return null;
    if (know.rail() === 'coaster' && ask('track')) return lesson('track', gestures.track());
    if (know.rail() === 'train' && trainsCome(desk.park.state) && ask('train')) return lesson('train', gestures.round());
    return null;
  }

  /** @returns {Lesson|null} the sun and somebody to walk along with: when all is quiet */
  function quiet() {
    if (know.idle() < QUIET || !rides(desk).length || know.tab()) return null;
    if (wanted(againName('sun')) && desk.t > 100) return lesson('sun', gestures.sun(root));
    if (wanted(againName('follow')) && gestures.visitor().at()) return lesson('follow', gestures.visitor());
    return null;
  }

  /** How much stands there, and how many coasters and trains: who adds one knows how. */
  let before = { park: null, stays: 0, rails: 0, wet: 0 };

  function count() {
    const { state } = desk.park;
    const live = (list) => list.filter((stay) => stay.until === undefined);
    return {
      park: desk.park, stays: live(state.rides).length + live(state.things).length, wet: state.water?.size ?? 0,
      rails: live(state.rides).filter((ride) => ride.kind === 'coaster').length + live(state.trains ?? []).length,
    };
  }

  return {
    now: () => place() ?? balloon() ?? draw() ?? quiet(),
    /** On every frame: what the child did by itself needs no hand any more. */
    step() {
      const now = count();
      if (now.park === before.park && now.stays > before.stays && wanted(againName('place'))) know.done(againName('place'));
      if (now.park === before.park && now.wet > before.wet && wanted(againName('water'))) know.done(againName('water'));
      if (now.park === before.park && now.rails > before.rails) {
        if (wanted(againName('track'))) know.done(againName('track'));
        if (wanted(againName('train'))) know.done(againName('train'));
      }
      before = now;
    },
  };
}
