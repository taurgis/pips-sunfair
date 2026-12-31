/**
 * @file What there is to learn right now, at most one thing (docs/onboarding.md). Each lesson has a line, said once,
 * and a gesture that the hand shows. A lesson is over when the child has done it, whether the hand showed it or not.
 */
import { RIDES, THINGS } from '../shared/catalog/index.js';
import { AFTERNOON, waterOn } from '../shared/first-days.js';
import { isEvening } from '../shared/clock.js';
import { trainsCome } from '../core/park/index.js';
import { createNext } from './coach-next.js';
import { createSuggest } from './coach-suggest.js';

/** @typedef {import('./game.js').Desk} Desk */
/** `phase`: which step of the lesson, so that the hand shows each step once. */
/**
 * @typedef {{
 *   id: string, phase?: string, say?: string, hand: import('../ui/play/coach-hand.js').Gesture|null,
 *   ghost?: { kind: string, x: number, y: number, fits: boolean } | { coaster: import('../contracts.js').Track }, once?: number,
 *   patience?: number,
 * }} Lesson `once`: the lesson is over when the hand has shown it for so many seconds. `patience`: after so many seconds
 *   it makes way for the next one, and does not come back today
 */

/** The sun is explained so long after the animal of the story has eaten, in seconds. */
const AFTER_EATING = 6;
/** So long a lesson that nothing waits for stands before it makes way, in seconds. */
const PATIENT = 25;
/** In its lesson the hand takes the sun far, so that it is seen: on to eleven o'clock while that is far, else back. */
const ELEVEN = 300;
const FAR = 150;
const farDrag = (from) => (from <= ELEVEN - FAR ? ELEVEN : from - ELEVEN);
/** The arrows are shown once somebody goes round, at the latest so long after the first ride stands, in seconds. */
const GOING = 8;
/** So long the hand shows the arrows, in seconds. */
const ARROWS = 8;
/** So long nothing has happened before Pip suggests to walk along, in seconds. */
const QUIET = 8;
/** How far Pip's hand pulls the handle of a hill, in pixels, and for how long: one turn of it. */
const PULLED = 70;
const ONE_TURN = 3;

/** @param {Desk} desk */
export const rides = (desk) => desk.park.state.rides.filter((ride) => ride.until === undefined);
/** @param {Desk} desk */
export const foodStands = (desk) => desk.park.state.things.some((thing) => thing.until === undefined && THINGS[thing.kind]?.serves === 'hungry');

/**
 * @param {Desk} desk
 * @param {{
 *   learnt(name: string): boolean, gestures: ReturnType<typeof import('./coach-gestures.js').createGestures>,
 *   first: ReturnType<typeof import('./coach-balloon.js').createFirstBalloon>, root: () => (HTMLElement|null),
 *   tab: () => (string|null), rail: () => string, ground: () => string, idle: () => number,
 *   tapped: () => boolean, busy: () => boolean, walking: () => boolean, started: (id: string) => boolean, mark(name: string): void,
 *   ate: () => number, retired: (id: string) => boolean, wiggle(): void,
 * }} know `tapped`: the first balloon was tapped. `busy`: its story runs. `walking`: the card of somebody who is followed
 *   is open. `started`: a lesson that was offered today, `retired`: one that made way. `ate`: seconds since the animal of
 *   the story ate, or -1
 */
export function createLessons(desk, know) {
  const { learnt, gestures, first, retired } = know;
  const next = createNext(desk, know);
  /** What day one still asks of the child once it has been offered or has learnt it. */
  const known = (id) => learnt(id) || retired(id) || know.started(id);
  const suggest = createSuggest(desk, {
    learnt, mark: know.mark, idle: know.idle, walking: know.walking, root: know.root, gestures,
    ready: () => !know.busy() && know.ate() >= 0 && known('sun') && known('follow'),
  });
  /** How long the first ride has stood, in seconds. */
  let stood = 0;

  /** To a tab and a thing in it: the hand points at what is still to be tapped. */
  function choose(tab, kind, after) {
    if (desk.building.chosen !== kind) return { phase: know.tab() === tab ? 'item' : 'tab', hand: { key: know.tab() === tab ? `item-${kind}` : `tab-${tab}` } };
    return { phase: 'place', ...after() };
  }

  /** @returns {Lesson|null} the first ride of all */
  function ride(day) {
    if (day !== 1 || rides(desk).length) return null;
    const chosen = desk.building.chosen;
    if (!chosen || !RIDES[chosen]) {
      const open = know.tab() === 'rides';
      return { id: 'ride', say: 'welcome', phase: open ? 'item' : 'tab', hand: { key: open ? 'item-carousel' : 'tab-rides' } };
    }
    const at = gestures.freeSpot(chosen);
    return { id: 'ride', phase: 'place', say: 'place', hand: at ? { at } : null };
  }

  /** @returns {Lesson|null} the balloon, and then the ice cream stall it asks for */
  function balloon(day) {
    if (day !== 1 || !first.shown) return null;
    if (!know.tapped()) return learnt('balloon') ? null : { id: 'balloon', say: 'balloon', hand: { key: 'balloon-0' } };
    if (learnt('stall') || foodStands(desk) || !first.pick) return null;
    const { lot } = first.pick;
    const at = gestures.lot(lot);
    const step = choose('stalls', 'icecream', () => ({ hand: { at }, ghost: { kind: 'icecream', x: lot.x, y: lot.y, fits: true, face: lot.face } }));
    // "The sun went back", and then "what helps": the second comes by itself (coach-voice.js).
    return { id: 'stall', say: 'back', ...step };
  }

  const goesRound = () => {
    for (let n = 0; n < (desk.plan?.count ?? 0); n++) {
      if (desk.plan.visitor(n).legs.some((leg) => leg.kind === 'ride' && leg.from <= desk.t && leg.to > desk.t)) return true;
    }
    return false;
  };

  /**
   * @returns {Lesson|null} a child that has the first ride and waits for them to go round: the day can go faster. One that
   * puts more down right away hears it in the first quiet moment.
   */
  function faster(day) {
    if (day !== 1 || learnt('faster') || first.shown || isEvening(desk.t) || !rides(desk).length) return null;
    // Found by the child itself.
    if (desk.sun.pace > 1) {
      know.mark('faster');
      return null;
    }
    // "Too slow?" is no question for a day that stands still.
    if (!desk.sun.running) return null;
    const ready = know.started('faster') || (rides(desk).length === 1 ? stood >= GOING || goesRound() : know.idle() >= QUIET);
    return ready ? { id: 'faster', say: 'faster', hand: { key: 'fast', seconds: ARROWS } } : null;
  }

  /** @returns {Lesson|null} after the ice cream: the child may drag the sun itself */
  function sun(day) {
    if (day !== 1 || learnt('sun') || retired('sun') || know.ate() < AFTER_EATING || isEvening(desk.t) || !rides(desk).length) return null;
    return { id: 'sun', say: 'sun', patience: PATIENT, hand: gestures.sun(know.root, farDrag) };
  }

  /** @returns {Lesson|null} nothing that must be done: once, somebody to walk along with */
  function follow(day) {
    if (day !== 1 || learnt('follow') || retired('follow') || know.busy() || !rides(desk).length
      || !(learnt('stall') || desk.t >= AFTERNOON)) return null;
    if (!know.started('follow') && (know.idle() < QUIET || !gestures.visitor().at())) return null;
    return { id: 'follow', say: 'follow', patience: PATIENT, hand: gestures.visitor() };
  }

  /** The day on which the train was taught, while the park stays open. */
  let trainDay = null;

  /** @returns {Lesson|null} from the eighth day: a round for the little train */
  function train() {
    if (!trainsCome(desk.park.state) || learnt('train')) return null;
    trainDay = desk.park.state.day;
    const lesson = { id: 'train', say: 'train' };
    if (know.tab() !== 'track') return { ...lesson, phase: 'tab', hand: { key: 'tab-track' } };
    if (know.rail() !== 'train') return { ...lesson, phase: 'item', hand: { key: 'item-train' } };
    return { ...lesson, phase: 'draw', hand: gestures.round() };
  }

  /** @returns {Lesson|null} a day of its own after the train: a round of water */
  function water() {
    const { day, island } = desk.park.state;
    if (!waterOn(day, island) || learnt('water') || !learnt('train') || day === trainDay) return null;
    const lesson = { id: 'water', say: 'water' };
    if (know.tab() !== 'path') return { ...lesson, phase: 'tab', hand: { key: 'tab-path' } };
    if (know.ground() !== 'water') return { ...lesson, phase: 'item', hand: { key: 'item-water' } };
    return { ...lesson, phase: 'draw', hand: gestures.pond() };
  }

  /**
   * @returns {Lesson|null} once, without words: the hand pulls the handle on a hill, and the rails that would come of it
   * are lit. The handles are there while the coaster tool is chosen (coaster-handles.js).
   */
  function pull() {
    if (learnt('pull') || know.tab() !== 'track' || know.rail() !== 'coaster') return null;
    // The top of the lift where it can be pulled: the most changes with it.
    const node = /** @type {any} */ (know.root()?.querySelector?.('[data-lift]') ?? know.root()?.querySelector?.('[data-pull]'));
    if (!node) return null;
    const way = () => {
      const box = node.isConnected ? node.getBoundingClientRect() : null;
      if (!box?.width) return [];
      const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
      return /** @type {[number, number][]} */ ([[x, y], [x, y + (node.getAttribute('data-pull') === 'up' ? -PULLED : PULLED)]]);
    };
    return { id: 'pull', once: ONE_TURN, hand: { way }, ...(node.pulled ? { ghost: { coaster: node.pulled } } : {}) };
  }

  /**
   * @returns {Lesson|null} once, without words: with one coaster there, the hand draws the next with a curl in it, which
   * gives a looping (docs/loops.md). Not before the handles were shown: one new thing at a time.
   */
  function curl() {
    if (learnt('curl') || !learnt('pull') || know.tab() !== 'track' || know.rail() !== 'coaster') return null;
    if (!rides(desk).some((ride) => ride.kind === 'coaster')) return null;
    return { id: 'curl', once: ONE_TURN, hand: gestures.curl() };
  }

  /** @returns {Lesson|null} from day two: the chest of rails, and riding along */
  function coaster(day) {
    if (day < 2 || !desk.park.state.known.includes('coaster')) return null;
    const stands = rides(desk).some((other) => RIDES[other.kind]?.track);
    // Who has chosen the little train is laying rails already: a coaster is not asked for over it.
    if (!stands && !learnt('track') && know.rail() !== 'train') {
      const drawing = know.tab() === 'track';
      return { id: 'track', say: 'track', phase: drawing ? 'draw' : 'tab', hand: drawing ? gestures.track() : { key: 'tab-track' } };
    }
    const there = desk.park.state.rides.some((other) => other.track && other.opens <= desk.t);
    // Not on the day of the train: right after its toot, "coming along?" would sound like the train, and it is not.
    const free = there && !learnt('along') && desk.park.state.day !== trainDay;
    return free ? { id: 'along', say: 'along', hand: { key: 'along' } } : null;
  }

  /** @returns {Lesson|null} the first warm and the first rainy day: a tree, a parasol */
  function weather() {
    const { kind } = desk.park.state;
    if ((kind !== 'warm' && kind !== 'rain') || learnt(kind)) return null;
    const thing = kind === 'warm' ? 'tree' : 'parasol';
    const at = desk.painter.toScreen(desk.camera.value.x, desk.camera.value.y);
    return { id: kind, say: kind, ...choose('green', thing, () => ({ hand: { at: () => at } })) };
  }

  return {
    /** On every frame: how long nothing was built. @param {number} dt seconds */
    step(dt) {
      next.step(dt);
      suggest.step(dt);
      if (rides(desk).length) stood += dt;
    },
    forget() {
      next.forget();
      suggest.forget();
      stood = 0;
    },
    /** What was suggested is over. */
    suggested: () => suggest.end(),
    /** @param {number} day @returns {Lesson|null} */
    now(day) {
      const early = ride(day) ?? (know.tapped() ? balloon(day) : null) ?? sun(day) ?? balloon(day) ?? faster(day);
      return early ?? next.now(day) ?? follow(day) ?? suggest.now(day) ?? pull() ?? curl() ?? train() ?? coaster(day) ?? water() ?? weather();
    },
  };
}
